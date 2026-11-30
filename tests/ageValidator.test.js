import test from "node:test";
import assert from "node:assert/strict";
import { isValidBouncerAge } from "../src/utils/ageValidator.js";

test("bouncer age validator rejects invalid calendar dates", () => {
    assert.equal(isValidBouncerAge("2001-02-29"), false);
    assert.equal(isValidBouncerAge("not-a-date"), false);
});

test("bouncer age validator accepts only ages 20 through 40", () => {
    const today = new Date();
    const dateForAge = age => {
        const date = new Date(today.getFullYear() - age, today.getMonth(), today.getDate());
        return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    };
    assert.equal(isValidBouncerAge(dateForAge(20)), true);
    assert.equal(isValidBouncerAge(dateForAge(40)), true);
    assert.equal(isValidBouncerAge(dateForAge(19)), false);
    assert.equal(isValidBouncerAge(dateForAge(41)), false);
});
