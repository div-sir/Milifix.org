import { readShare, writeShare } from "../../src/lib/meridiel-share.js";

export const GET = (request) => readShare(request);
export const POST = (request) => writeShare(request);
