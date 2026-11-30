
import { z } from "zod";

const passwordSchema = z.string()
    .min(8, "Password must be at least 8 characters")
    .max(72, "Password cannot exceed 72 characters")
    .refine(value => Buffer.byteLength(value, "utf8") <= 72, {
        message: "Password is too long when encoded"
    });

// BOUNCER REGISTRATION
export const registerSchema = z.object({
    fullName: z.string().trim().min(2).max(80),

    email: z.string()
        .trim()
        .email()
        .transform(value => value.toLowerCase()),

    phone: z.string()
        .regex(/^[6-9]\d{9}$/, "Enter a valid Indian mobile number"),

    password: passwordSchema,

    dateOfBirth: z.string().regex(
        /^\d{4}-\d{2}-\d{2}$/,
        "Date must be in YYYY-MM-DD format"
    )
});
export const companyProfileSchema = z.object({

    gstin: z.string()
        .trim()
        .toUpperCase()
        .regex(
            /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/,
            "Enter a valid GSTIN"
        ),

    companyWorkEmail: z.preprocess(
        value => value === "" ? undefined : value,
        z.string().trim().email().toLowerCase().optional()
    )

});

// RECRUITER REGISTRATION
export const recruiterRegisterSchema = z.object({
    fullName: z.string().trim().min(2).max(80),

    email: z.string()
        .trim()
        .email()
        .transform(value => value.toLowerCase()),

    phone: z.string()
        .regex(/^[6-9]\d{9}$/, "Enter a valid Indian mobile number"),

    password: passwordSchema,

    companyName: z.string().trim().min(2).max(120),

    companyType: z.string().trim().min(2).max(80),

    city: z.string().trim().optional(),

    state: z.string().trim().optional(),
    gstin: z.string()
    .trim()
    .toUpperCase()
    .regex(
        /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/,
        "Enter a valid 15-character GSTIN"
    ),

    country: z.string().trim().optional(),

    pincode: z.string()
        .regex(/^\d{6}$/, "Enter a valid 6-digit Indian pincode")
        .optional(),

    companyAddress: z.string().trim().min(5).max(300)
});


// SEND OTP
export const sendOTPSchema = z.object({
    phone: z.string()
        .regex(/^[6-9]\d{9}$/, "Enter a valid Indian mobile number")
});

// VERIFY OTP
export const verifyOTPSchema = z.object({
    phone: z.string()
        .regex(/^[6-9]\d{9}$/, "Enter a valid Indian mobile number"),

    otp: z.string()
        .regex(/^\d{6}$/, "OTP must contain 6 digits")
});

// SHARED LOGIN
export const loginSchema = z.object({
    identifier: z.string().trim().min(1),

    password: passwordSchema,

    role: z.enum(["BOUNCER", "RECRUITER"])
});

// VALIDATION MIDDLEWARE
export const validateRequest = (schema) => (req, res, next) => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
        return res.status(400).json({
            success: false,
            message: "Validation failed",
            errors: result.error.issues.map(issue => ({
                field: issue.path.join("."),
                message: issue.message
            }))
        });
    }

    req.body = result.data;
    next();
};

// FORGOT PASSWORD
export const forgotPasswordSchema = z.object({
    phone: z.string()
        .regex(/^[6-9]\d{9}$/, "Enter a valid Indian mobile number")
});

// RESET PASSWORD
export const resetPasswordSchema = z.object({
    phone: z.string()
        .regex(/^[6-9]\d{9}$/, "Enter a valid Indian mobile number"),

    otp: z.string()
        .regex(/^\d{6}$/, "OTP must contain 6 digits"),

    newPassword: passwordSchema
});
// CONTACT BOUNCER
export const contactBouncerSchema = z.object({
    contactMethod: z.enum(
        ["CALL", "WHATSAPP", "EMAIL"],
        {
            errorMap: () => ({
                message: "Contact method must be CALL, WHATSAPP, or EMAIL"
            })
        }
    )
});