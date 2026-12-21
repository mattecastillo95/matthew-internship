import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import { MemoryRouter } from "react-router-dom";
import axios from "axios";
import ExploreItems from "./ExploreItems";

jest.mock("axios", () => ({ get: jest.fn() }));

const url =
  "https://us-central1-nft-cloud-functions.cloudfunctions.net/explore";
const items = Array.from({ length: 16 }, (_, i) => ({
  title: `NFT ${i}`,
  nftId: 100 + i,
  authorId: 200 + i,
  nftImage: `/art-${i}.jpg`,
  authorImage: `/author-${i}.jpg`,
  price: i + 0.25,
  likes: 30 + i,
  expiryDate: null,
}));

function renderExplore() {
  render(
    <MemoryRouter>
      <ExploreItems />
    </MemoryRouter>
  );
}

function sortBy(value) {
  fireEvent.change(screen.getByRole("combobox", { name: "Sort items" }), {
    target: { value },
  });
}

const loadMore = () => screen.getByRole("button", { name: "Load more" });
const titles = () =>
  screen.getAllByRole("heading").map((node) => node.textContent);

test("shows eight cards, then reveals four at a time from the same response", async () => {
  axios.get.mockResolvedValueOnce({ data: items });
  renderExplore();

  expect(
    screen.getByRole("status", { name: "Loading items" })
  ).toBeInTheDocument();
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
  expect(axios.get).toHaveBeenCalledWith(url, expect.any(Object));
  await screen.findByText(items[0].title);

  for (const count of [8, 12, 16]) {
    if (count > 8) fireEvent.click(loadMore());
    expect(titles()).toEqual(items.slice(0, count).map((item) => item.title));
    expect(screen.getByRole("status")).toHaveTextContent(
      `Showing ${count} of 16 items`
    );
  }

  expect(screen.queryByRole("button")).not.toBeInTheDocument();
  expect(axios.get).toHaveBeenCalledTimes(1);
  const last = items[15];
  for (const link of screen.getAllByRole("link", { name: last.title })) {
    expect(link).toHaveAttribute("href", `/item-details/${last.nftId}`);
  }
  expect(
    screen.getByRole("link", { name: `Author of ${last.title}` })
  ).toHaveAttribute("href", `/author/${last.authorId}`);
});

test("requests each sort from the server, respects its order and resets pagination", async () => {
  axios.get.mockResolvedValueOnce({ data: items });
  renderExplore();
  await screen.findByText(items[0].title);
  for (const filter of [
    "price_low_to_high",
    "price_high_to_low",
    "likes_high_to_low",
    "",
  ]) {
    fireEvent.click(loadMore());
    const ordered = [...items.slice(5), ...items.slice(0, 5)];
    axios.get.mockResolvedValueOnce({ data: ordered });
    sortBy(filter);
    expect(axios.get).toHaveBeenLastCalledWith(
      filter ? `${url}?filter=${filter}` : url,
      expect.any(Object)
    );
    expect(
      screen.getByRole("status", { name: "Loading items" })
    ).toBeInTheDocument();
    await screen.findByText(ordered[0].title);
    expect(titles()).toEqual(ordered.slice(0, 8).map((item) => item.title));
  }
});

test("a late response cannot replace the most recent sort", async () => {
  let resolveFirst;
  axios.get
    .mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveFirst = resolve;
        })
    )
    .mockResolvedValueOnce({ data: [items[12]] });
  renderExplore();
  const { signal } = axios.get.mock.calls[0][1];
  sortBy("likes_high_to_low");
  expect(signal.aborted).toBe(true);
  await screen.findByText(items[12].title);
  await act(async () => resolveFirst({ data: items }));
  expect(titles()).toEqual([items[12].title]);
});

test("retries the selected sort and handles empty results", async () => {
  axios.get
    .mockResolvedValueOnce({ data: items })
    .mockResolvedValueOnce({ data: [null] })
    .mockResolvedValueOnce({ data: [] });
  renderExplore();
  await screen.findByText(items[0].title);
  sortBy("price_high_to_low");
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Couldn't load items."
  );
  fireEvent.click(screen.getByRole("button", { name: "Try again" }));
  expect(axios.get).toHaveBeenLastCalledWith(
    `${url}?filter=price_high_to_low`,
    expect.any(Object)
  );
  expect(await screen.findByText("No items available.")).toBeInTheDocument();
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
});

test("links the legacy seller entry to the matching profile even when sorted first", async () => {
  const legacy = {
    ...items[15],
    authorId: 1,
    authorImage: items[0].authorImage,
  };
  axios.get.mockResolvedValueOnce({
    data: [legacy, ...items.slice(1, 9), items[0]],
  });
  renderExplore();
  const avatar = await screen.findByRole("link", {
    name: `Author of ${legacy.title}`,
  });
  expect(avatar).toHaveAttribute("href", `/author/${items[0].authorId}`);
  fireEvent.click(loadMore());
  expect(titles()).toHaveLength(10);
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
});
