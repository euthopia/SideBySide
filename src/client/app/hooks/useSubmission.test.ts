import { act, renderHook } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { useSubmission } from "./useSubmission.ts";

it("sends once, however fast somebody taps", async () => {
  const { result } = renderHook(useSubmission);
  const request = vi.fn(async () => undefined);
  const { submit } = result.current;
  await act(async () => {
    await Promise.all([submit(request), submit(request)]);
  });
  expect(request).toHaveBeenCalledTimes(1);
  await act(() => submit(request));
  expect(request).toHaveBeenCalledTimes(2);
});
