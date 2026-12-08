import { test } from "node:test";
import assert from "node:assert/strict";
import { validateShape, safeUploadName } from "./validate.ts";

const current = {
    hero: { title: "Hi", count: 2, on: true, portrait: { src: "/a.png", width: 10 } },
    list: [
        { name: "a", hint: "x" },
        { name: "b", min: 3 },
    ],
    tags: ["one", "two"],
};

test("identical shape passes", () => {
    assert.deepEqual(validateShape(current, structuredClone(current)), []);
});

test("changed kind is reported with its path", () => {
    const next = structuredClone(current) as any;
    next.hero.title = ["oops"];
    const errors = validateShape(current, next);
    assert.equal(errors.length, 1);
    assert.match(errors[0], /hero\.title/);
});

test("missing and extra keys outside arrays are reported", () => {
    const next = structuredClone(current) as any;
    delete next.hero.count;
    next.hero.extra = "x";
    const errors = validateShape(current, next);
    assert.equal(errors.length, 2);
    assert.ok(errors.some((e) => e.includes("hero.count")));
    assert.ok(errors.some((e) => e.includes("hero.extra")));
});

test("missing top-level section is reported", () => {
    const next = structuredClone(current) as any;
    delete next.tags;
    assert.match(validateShape(current, next)[0], /tags/);
});

test("arrays may change length and items may omit optional keys", () => {
    const next = structuredClone(current) as any;
    next.list.push({ name: "c" }, { name: "d", hint: "y", min: 1 });
    next.tags = [];
    assert.deepEqual(validateShape(current, next), []);
});

test("array items are checked against the keys and kinds seen in the array", () => {
    const next = structuredClone(current) as any;
    next.list.push({ name: 5 }, { nope: "x" });
    next.tags.push({ not: "a string" });
    const errors = validateShape(current, next);
    assert.equal(errors.length, 3);
    assert.ok(errors.some((e) => e.includes("list[2].name")));
    assert.ok(errors.some((e) => e.includes("list[3].nope")));
    assert.ok(errors.some((e) => e.includes("tags[2]")));
});

test("upload names are cleaned and keep a safe extension", () => {
    assert.equal(safeUploadName("../../My Photo.PNG", 1), "my-photo-1.png");
    assert.equal(safeUploadName("C:\\fakepath\\shot 01.webp", 7), "shot-01-7.webp");
    assert.equal(safeUploadName(".jpg", 2), "image-2.jpg");
});

test("disallowed upload types are rejected", () => {
    assert.equal(safeUploadName("x.exe", 1), null);
    assert.equal(safeUploadName("page.html", 1), null);
    assert.equal(safeUploadName("noextension", 1), null);
});
