/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as _shared_admin from "../_shared/admin.js";
import type * as _shared_auth from "../_shared/auth.js";
import type * as _shared_content from "../_shared/content.js";
import type * as _shared_email from "../_shared/email.js";
import type * as _shared_ids from "../_shared/ids.js";
import type * as _shared_layout from "../_shared/layout.js";
import type * as _shared_rateLimit from "../_shared/rateLimit.js";
import type * as admin_milestones from "../admin/milestones.js";
import type * as admin_roadmaps from "../admin/roadmaps.js";
import type * as admin_topics from "../admin/topics.js";
import type * as auth from "../auth.js";
import type * as http from "../http.js";
import type * as progress from "../progress.js";
import type * as roadmaps from "../roadmaps.js";
import type * as users from "../users.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  "_shared/admin": typeof _shared_admin;
  "_shared/auth": typeof _shared_auth;
  "_shared/content": typeof _shared_content;
  "_shared/email": typeof _shared_email;
  "_shared/ids": typeof _shared_ids;
  "_shared/layout": typeof _shared_layout;
  "_shared/rateLimit": typeof _shared_rateLimit;
  "admin/milestones": typeof admin_milestones;
  "admin/roadmaps": typeof admin_roadmaps;
  "admin/topics": typeof admin_topics;
  auth: typeof auth;
  http: typeof http;
  progress: typeof progress;
  roadmaps: typeof roadmaps;
  users: typeof users;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
