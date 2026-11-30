import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import Job from "../src/models/jobModel.js";
import JobApplication from "../src/models/jobApplicationModel.js";

test("job model uses recruiterId and the shared ACTIVE/DRAFT/CLOSED status contract", async () => {
    const job = new Job({
        recruiterId: new mongoose.Types.ObjectId(),
        companyName: "ShieldForce Demo",
        title: "Event Security",
        city: "Jodhpur",
        venueAddress: "Test venue",
        eventDate: new Date("2027-01-15T00:00:00.000Z"),
        startTime: "18:00",
        endTime: "23:00",
        payPerShift: 1500,
        status: "ACTIVE"
    });
    await assert.doesNotReject(job.validate());
    job.status = "PUBLISHED";
    await assert.rejects(job.validate());
});

test("job applications use the same jobId/bouncerId fields as both app sides", async () => {
    const application = new JobApplication({
        jobId: new mongoose.Types.ObjectId(),
        bouncerId: new mongoose.Types.ObjectId(),
        pipelineStage: "SHORTLISTED"
    });
    await assert.doesNotReject(application.validate());
});
