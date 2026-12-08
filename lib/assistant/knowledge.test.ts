import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type { Content } from "@/data/content";
import { answerLocally, buildChunks, knowledgeText, tokens } from "./knowledge.ts";

const content = JSON.parse(readFileSync(new URL("../../data/content.json", import.meta.url), "utf8")) as Content;

test("availability questions get the availability row", () => {
    const a = answerLocally("Is Jom available for a full-time role?", content);
    assert.equal(a.unknown, false);
    assert.match(a.text, /January 2027/);
});

test("a technology question lists every project that uses it", () => {
    const a = answerLocally("Has he built Shopify stores?", content);
    assert.equal(a.unknown, false);
    for (const name of ["Fan Day Nation", "Niko Stones", "REMYNEWYORK"]) assert.match(a.text, new RegExp(name));
});

test("AI questions mention the workflow or the tools", () => {
    const a = answerLocally("How does he use AI?", content);
    assert.equal(a.unknown, false);
    assert.match(a.text, /AI/);
});

test("hiring questions give the email address", () => {
    const a = answerLocally("How do I hire him?", content);
    assert.equal(a.unknown, false);
    assert.match(a.text, new RegExp(content.site.email.replace(/\./g, "\\.")));
});

test("questions the site can't answer say so instead of guessing", () => {
    const a = answerLocally("What is his favourite pizza topping?", content);
    assert.equal(a.unknown, true);
    assert.equal(a.text, content.assistant.noAnswer);
});

test("empty questions are unknown", () => {
    assert.equal(answerLocally("   ", content).unknown, true);
});

test("Japanese text is split into character pairs", () => {
    assert.deepEqual(tokens("仕事"), ["仕事"]);
    assert.ok(tokens("ウェブ開発").includes("開発"));
});

test("the AI knowledge has no highlight marks and covers every project", () => {
    const text = knowledgeText(content);
    assert.doesNotMatch(text, /==/);
    for (const p of content.projects.items) assert.match(text, new RegExp(p.title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
    assert.ok(buildChunks(content).length > 20);
});

test("a technology named inside Japanese text still lists its projects", () => {
    const ja = JSON.parse(readFileSync(new URL("../../data/locales/ja.json", import.meta.url), "utf8")) as Content;
    const a = answerLocally("Shopifyストアを作ったことはありますか？", ja);
    assert.match(a.text, /Fan Day Nation, Niko Stones, REMYNEWYORK/);
});
