/** 여러 줄로 적은 글을 다듬는다. 줄바꿈은 살리고 빈 줄은 하나까지만 남긴다. */
export const cleanBody = (raw: unknown) => (typeof raw === "string" ? raw.normalize("NFC").replace(/\r\n?/g, "\n").replace(/[^\S\n]+/g, " ").replace(/ ?\n ?/g, "\n").replace(/\n{3,}/g, "\n\n").trim() : "");
