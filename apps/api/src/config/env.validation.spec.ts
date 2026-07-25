/**
 * Unit tests for environment validation.
 */

import { validateEnv } from "../config/env.validation";

describe("validateEnv", () => {
  const REQUIRED_ENV = {
    NEXT_PUBLIC_SUPABASE_URL: "https://test.supabase.co",
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.test",
    SUPABASE_SERVICE_ROLE_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.service",
    OPENROUTER_API_KEY: "sk-or-test-key",
    ENCRYPTION_KEY: "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef",
  };

  let originalEnv: NodeJS.ProcessEnv;

  beforeEach(() => {
    originalEnv = { ...process.env };
    // Set all required vars
    Object.assign(process.env, REQUIRED_ENV);
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it("passes with all required env vars", () => {
    const result = validateEnv();
    expect(result.NEXT_PUBLIC_SUPABASE_URL).toBe("https://test.supabase.co");
    expect(result.OPENROUTER_API_KEY).toBe("sk-or-test-key");
  });

  it("applies default values for optional vars", () => {
    const result = validateEnv();
    expect(result.API_PORT).toBe("4000");
    // NODE_ENV is 'test' when running under Jest
    expect(["development", "test", "production"]).toContain(result.NODE_ENV);
    expect(result.LOG_LEVEL).toBe("info");
  });

  it("exits process when required var is missing", () => {
    delete process.env.OPENROUTER_API_KEY;

    const mockExit = jest
      .spyOn(process, "exit")
      .mockImplementation((() => {}) as never);
    const mockError = jest
      .spyOn(console, "error")
      .mockImplementation(() => {});

    validateEnv();

    expect(mockExit).toHaveBeenCalledWith(1);
    expect(mockError).toHaveBeenCalled();

    mockExit.mockRestore();
    mockError.mockRestore();
  });

  it("exits when SUPABASE_URL is not a valid URL", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "not-a-url";

    const mockExit = jest
      .spyOn(process, "exit")
      .mockImplementation((() => {}) as never);
    const mockError = jest
      .spyOn(console, "error")
      .mockImplementation(() => {});

    validateEnv();

    expect(mockExit).toHaveBeenCalledWith(1);

    mockExit.mockRestore();
    mockError.mockRestore();
  });
});
