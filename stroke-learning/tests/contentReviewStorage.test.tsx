import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { ContentReviewDashboard } from "@/components/content-review/ContentReviewDashboard";
import { contentAdapter } from "@/lib/content/contentAdapter";

afterEach(() => { cleanup(); vi.restoreAllMocks(); localStorage.clear(); });

it("keeps review edits and export available when persistence fails", async () => {
  const items = (await contentAdapter.getReviewItems()).slice(0, 1);
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new DOMException("Full", "QuotaExceededError"); });
  render(<ContentReviewDashboard items={items} />);
  const statusSelect = within(screen.getByRole("article")).getByLabelText("Review status");
  await waitFor(() => expect(statusSelect).toBeEnabled());
  const nextStatus = items[0].reviewStatus === "pending" ? "reviewed" : "pending";
  fireEvent.change(statusSelect, { target: { value: nextStatus } });
  expect(screen.getByRole("status")).toHaveTextContent("บันทึกลงเบราว์เซอร์ไม่ได้");
  expect(statusSelect).toHaveValue(nextStatus);
  expect(screen.getByRole("button", { name: "Export changed JSON" })).toBeEnabled();
});

it("does not overwrite stored review work merely by opening the dashboard", async () => {
  const items = (await contentAdapter.getReviewItems()).slice(0, 1);
  const saved = { [`${items[0].module}-${items[0].id}`]: "uncertain" };
  localStorage.setItem("stroke-content-review-status-overrides-v1", JSON.stringify(saved));
  const write = vi.spyOn(Storage.prototype, "setItem");
  render(<ContentReviewDashboard items={items} />);
  await waitFor(() => expect(within(screen.getByRole("article")).getByLabelText("Review status")).toHaveValue("uncertain"));
  expect(write).not.toHaveBeenCalled();
});
