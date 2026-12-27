import type { APIRoute } from 'astro';
import { shrineMapData } from '../../lib/shrine-map-data';
import { japanToday } from '../../lib/limited-items';

// 給 MCP（src/lib/shrine-mcp.js）與其他程式讀的公開資料，每次部署時重新產生。
export const GET: APIRoute = () => Response.json(shrineMapData(japanToday()));
