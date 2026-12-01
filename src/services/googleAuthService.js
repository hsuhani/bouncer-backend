
import crypto from "crypto";

import User from "../models/userModel.js";
import RefreshSession from "../models/refreshSessionModel.js";
import SocialAuthSession from "../models/socialAuthSessionModel.js";

import {
    generateAccessToken,
    generateRefreshToken,
    hashRefreshToken
} from "../utils/tokenUtils.js";

import { verifyGoogleToken } from "../utils/googleAuth.js";
import RecruiterProfile from "../models/recruiterProfileModel.js";
import { isValidBouncerAge } from "../utils/ageValidator.js";
const createLoginSession = async (user) => {
    const refreshToken = generateRefreshToken();

    const session = await RefreshSession.create({
        user: user._id,
        currentTokenHash: hashRefreshToken(refreshToken),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    });

    const accessToken = generateAccessToken(user, session._id);

    return {
        accessToken,
        refreshToken,
        user: {
            id: user._id,
            fullName: user.fullName,
            email: user.email,
            phone: user.phone,
            role: user.role,
            isPhoneVerified: user.isPhoneVerified
        }
    };
};

// GOOGLE LOGIN / REGISTRATION START
export const googleAuthentication = async (idToken) => {

    const googleUser = await verifyGoogleToken(idToken);

    // Find account already linked with this Google identity
    const existingUser = await User.findOne({
        googleId: googleUser.googleId
    });

    if (existingUser) {

        if (!existingUser.isActive) {
            throw Object.assign(
                new Error("Your account is inactive"),
                { statusCode: 403 }
            );
        }

        if (!existingUser.isPhoneVerified) {
            throw Object.assign(
                new Error("Please verify your phone number first"),
                { statusCode: 403 }
            );
        }

        const result = await createLoginSession(existingUser);

        return {
            registrationRequired: false,
            ...result
        };
    }

    // Never automatically link an existing local account by email
    const emailExists = await User.findOne({
        email: googleUser.email
    });

    if (emailExists) {
        throw Object.assign(
            new Error(
                "An account with this email already exists. Log in using your existing method and link Google securely."
            ),
            { statusCode: 409 }
        );
    }

    // Create temporary registration session
    const registrationToken = crypto.randomBytes(48).toString("hex");

    const tokenHash = crypto
        .createHash("sha256")
        .update(registrationToken)
        .digest("hex");

    await SocialAuthSession.create({
        provider: "GOOGLE",
        providerId: googleUser.googleId,
        email: googleUser.email,
        fullName: googleUser.fullName,
        tokenHash,
        expiresAt: new Date(Date.now() + 10 * 60 * 1000)
    });

    return {
        registrationRequired: true,
        registrationToken,
        expiresIn: 600,
        user: {
            fullName: googleUser.fullName,
            email: googleUser.email
        }
    };
};

export const completeGoogleRegistration = async (data) => {
    const tokenHash = crypto
        .createHash("sha256")
        .update(data.registrationToken)
        .digest("hex");

    const socialSession = await SocialAuthSession.findOne({
        provider: "GOOGLE",
        tokenHash,
        expiresAt: { $gt: new Date() }
    });

    if (!socialSession) {
        throw Object.assign(
            new Error("Registration session is invalid or expired. Please try Google login again."),
            { statusCode: 401 }
        );
    }

    // Validate Bouncer age
    if (data.role === "BOUNCER") {
        if (!isValidBouncerAge(data.dateOfBirth)) {
            throw Object.assign(
                new Error("Bouncers must be between 20 and 40 years old"),
                { statusCode: 400 }
            );
        }
    }

    // Prevent duplicate email or phone accounts
    const existingUser = await User.findOne({
        $or: [
            { email: socialSession.email },
            { phone: data.phone }
        ]
    });

    if (existingUser) {
        throw Object.assign(
            new Error("Email or phone number is already registered. Please log in using your existing account."),
            { statusCode: 409 }
        );
    }

    // Consume the temporary registration token.
    // This prevents the same token from creating multiple accounts.
    const consumedSession = await SocialAuthSession.findOneAndDelete({
        _id: socialSession._id,
        tokenHash,
        expiresAt: { $gt: new Date() }
    });

    if (!consumedSession) {
        throw Object.assign(
            new Error("Registration session has already been used or expired."),
            { statusCode: 401 }
        );
    }

    let user;

    try {
        user = await User.create({
            fullName: data.fullName,
            email: socialSession.email,
            phone: data.phone,
            ...(data.role === "BOUNCER" && {
                dateOfBirth: new Date(`${data.dateOfBirth}T00:00:00.000Z`)
            }),
            role: data.role,
            googleId: socialSession.providerId,
            authProvider: "GOOGLE",
            isPhoneVerified: false,
            isActive: true
        });

        // Create Recruiter profile when role is RECRUITER
        if (data.role === "RECRUITER") {
            await RecruiterProfile.create({
                user: user._id,
                companyName: data.companyName,
                companyType: data.companyType,
                companyAddress: data.companyAddress,
                city: data.city || "",
                state: data.state || "",
                country: data.country || "India",
                pincode: data.pincode || "",
                gstin: data.gstin,
                verificationStatus: "PENDING"
            });
        }

    } catch (error) {
        // Avoid leaving an incomplete user if profile creation fails
        if (user?._id) {
            await User.deleteOne({ _id: user._id });
        }

        if (error.code === 11000) {
            throw Object.assign(
                new Error("Email, phone, or Google account is already registered."),
                { statusCode: 409 }
            );
        }

        throw error;
    }

    return {
        message: "Registration completed. Please verify your phone number.",
        user: {
            id: user._id,
            fullName: user.fullName,
            email: user.email,
            phone: user.phone,
            role: user.role,
            isPhoneVerified: user.isPhoneVerified
        }
    };
};

