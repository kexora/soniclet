export interface CloudflareEnv {
  ADMIN_ID?: string;
  ADMIN_PASSWORD?: string;
  ADMIN_PASSWORD_HASH?: string;
  ADMIN_SESSION_SECRET?: string;
  GITHUB_TOKEN?: string;
  GITHUB_REPO?: string;
  GITHUB_BRANCH?: string;
  YOUTUBE_API_KEY?: string;
  ASSETS?: {
    fetch: (input: Request | string) => Promise<Response>;
  };
}

export interface PagesEventContext<E = CloudflareEnv> {
  request: Request;
  env: E;
  params: Record<string, string>;
  next: () => Promise<Response>;
}

export type PagesFunctionHandler<E = CloudflareEnv> = (
  context: PagesEventContext<E>,
) => Promise<Response> | Response;
