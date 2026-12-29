// Stand-in for next/root-params, which only exists inside a Next.js build.
// Tests set the language with vi.mock("next/root-params", ...) when needed.
export async function lang(): Promise<string | undefined> {
  return undefined;
}
