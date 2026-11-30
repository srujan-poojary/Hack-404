export interface SiteRoute {
  path: string;
  label: string;
  category: string;
  description: string;
}

export const SITE_ROUTES: SiteRoute[] = [
  {
    path: "/",
    label: "The Nexus (Home)",
    category: "Gateway",
    description: "Central command hub of the construct",
  },
  {
    path: "/products",
    label: "Neural Decks (Products)",
    category: "Hardware",
    description: "Cybernetic implants and signal transceivers",
  },
  {
    path: "/docs",
    label: "System Manifest (Docs)",
    category: "Knowledge",
    description: "Architectural specifications of the simulation",
  },
  {
    path: "/about",
    label: "The Resistance (About)",
    category: "Personnel",
    description: "Operators surviving outside the simulation",
  },
];

export function levenshteinDistance(a: string, b: string): number {
  const matrix: number[][] = [];
  for (let i = 0; i <= b.length; i++) matrix[i] = [i];
  for (let j = 0; j <= a.length; j++) matrix[0][j] = j;

  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1, // substitution
          matrix[i][j - 1] + 1,     // insertion
          matrix[i - 1][j] + 1      // deletion
        );
      }
    }
  }
  return matrix[b.length][a.length];
}

export function findBestRouteMatch(brokenPath: string): { route: SiteRoute; confidence: number } {
  const clean = brokenPath.replace(/^\/+|\/+$/g, "").toLowerCase();
  
  if (!clean) {
    return { route: SITE_ROUTES[0], confidence: 1 };
  }

  let bestRoute = SITE_ROUTES[0];
  let minDistance = Infinity;

  for (const route of SITE_ROUTES) {
    const routeClean = route.path.replace(/^\/+|\/+$/g, "").toLowerCase();
    const distance = levenshteinDistance(clean, routeClean);
    const maxLen = Math.max(clean.length, routeClean.length) || 1;
    const similarity = 1 - distance / maxLen;

    if (distance < minDistance) {
      minDistance = distance;
      bestRoute = route;
    }
  }

  const maxLen = Math.max(clean.length, bestRoute.path.replace(/^\/+|\/+$/g, "").length) || 1;
  const confidence = Math.max(0.1, Number((1 - minDistance / maxLen).toFixed(2)));

  return { route: bestRoute, confidence };
}
