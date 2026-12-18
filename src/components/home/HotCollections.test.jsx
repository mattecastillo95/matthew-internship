import React from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom";
import { MemoryRouter } from "react-router-dom";
import axios from "axios";
import HotCollections from "./HotCollections";

jest.mock("axios", () => ({ get: jest.fn() }));
jest.mock("keen-slider/react", () => ({
  useKeenSlider: () => [null, { current: {} }],
}));

const collections = Array.from({ length: 6 }, (_, i) => ({
  id: i + 1,
  title: `Collection ${i}`,
  nftId: 100 + i,
  authorId: 200 + i,
  code: 300 + i,
  nftImage: `/collection-${i}.jpg`,
  authorImage: `/author-${i}.jpg`,
}));

function renderCollections() {
  return render(
    <MemoryRouter>
      <HotCollections />
    </MemoryRouter>
  );
}

test("replaces the loading cards with all six collections and their own links", async () => {
  axios.get.mockResolvedValueOnce({ data: collections });
  renderCollections();

  expect(screen.getByRole("status")).toBeInTheDocument();
  expect(await screen.findAllByRole("heading", { level: 4 })).toHaveLength(6);
  expect(screen.queryByRole("status")).not.toBeInTheDocument();

  for (const item of collections) {
    const image = screen.getByAltText(item.title);
    expect(image).toHaveAttribute("src", item.nftImage);
    const links = screen.getAllByRole("link", { name: item.title });
    expect(links).toHaveLength(2);
    for (const link of links) {
      expect(link).toHaveAttribute("href", `/item-details/${item.nftId}`);
    }
    expect(screen.getByText(`ERC-${item.code}`)).toBeInTheDocument();
    const author = screen.getByRole("link", { name: `Author of ${item.title}` });
    expect(author).toHaveAttribute("href", `/author/${item.authorId}`);
    expect(within(author).getByAltText("")).toHaveAttribute(
      "src",
      item.authorImage
    );
  }
});

test("allows a failed request to be retried", async () => {
  axios.get.mockRejectedValueOnce(new Error("Offline")).mockResolvedValueOnce({
    data: collections,
  });
  renderCollections();

  fireEvent.click(await screen.findByRole("button", { name: "Try again" }));
  expect(await screen.findByText("Collection 0")).toBeInTheDocument();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

test("handles an empty collection list", async () => {
  axios.get.mockResolvedValueOnce({ data: [] });
  renderCollections();

  expect(
    await screen.findByText("No collections available.")
  ).toBeInTheDocument();
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
});

test("cancels the request when the user leaves the page", () => {
  axios.get.mockReturnValueOnce(new Promise(() => {}));
  const { unmount } = renderCollections();
  const [, { signal }] = axios.get.mock.calls[0];
  unmount();
  expect(signal.aborted).toBe(true);
});
