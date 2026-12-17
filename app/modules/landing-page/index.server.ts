import { db as appDb } from "~/db";
import type { Db } from "./lib/db";
import { loadLandingPage } from "./lib/load-landing-page.server";

export type {
  CatalogueStats,
  FeaturedCourse,
} from "./lib/load-landing-page.server";

/**
 * What the landing page shows anyone, signed in or not: the newest published
 * courses and the size of the published catalogue. The app uses
 * `landingPage`; tests build their own against a test database.
 */
export function createLandingPage(db: Db) {
  return {
    /**
     * The three newest published courses, each with its lesson count, and
     * counts of published courses, their lessons, categories and
     * instructors. Drafts and archived courses count for nothing.
     */
    load() {
      return loadLandingPage(db);
    },
  };
}

export const landingPage = /* @__PURE__ */ createLandingPage(appDb);
