import type { APIRoute } from 'astro'
import { getCreditCards } from '../../../lib/cms'
import { travelMcpData } from '../../../lib/travel-mcp-data'

// Same build-time Payload snapshot and review rules as the TRAVEL directory.
export const GET: APIRoute = async () => Response.json(travelMcpData(await getCreditCards()))
