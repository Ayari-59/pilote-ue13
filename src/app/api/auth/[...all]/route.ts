import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/server/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const h = () => toNextJsHandler(auth());
export const GET = (req: Request) => h().GET(req);
export const POST = (req: Request) => h().POST(req);
