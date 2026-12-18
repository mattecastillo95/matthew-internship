import React from "react";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom";
import { MemoryRouter } from "react-router-dom";
import axios from "axios";
import NewItems from "./NewItems";

jest.mock("axios", () => ({ get: jest.fn() }));
jest.mock("keen-slider/react", () => ({
  useKeenSlider: () => [null, { current: {} }],
}));

const items = Array.from({ length: 7 }, (_, i) => ({
  id: i + 1,
  title: `NFT ${i}`,
  nftId: 100 + i,
  authorId: 200 + i,
  nftImage: `/art-${i}.jpg`,
  authorImage: `/author-${i}.jpg`,
  price: i + 0.25,
  likes: 30 + i,
  expiryDate: null,
}));

function renderItems() {
  return render(
    <MemoryRouter>
      <NewItems />
    </MemoryRouter>
  );
}

test("loads the New Items feed and links each artwork, title and avatar by ID", async () => {
  axios.get.mockResolvedValueOnce({ data: items });
  renderItems();

  expect(
    screen.getByRole("status", { name: "Loading items" })
  ).toBeInTheDocument();
  expect(axios.get).toHaveBeenCalledWith(
    "https://us-central1-nft-cloud-functions.cloudfunctions.net/newItems",
    expect.any(Object)
  );
  expect(await screen.findAllByRole("heading", { level: 4 })).toHaveLength(7);
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
  expect(screen.queryByRole("timer")).not.toBeInTheDocument();

  for (const item of items) {
    const image = screen.getByAltText(item.title);
    expect(image).toHaveAttribute("src", item.nftImage);
    const links = screen.getAllByRole("link", { name: item.title });
    expect(links).toHaveLength(2);
    for (const link of links) {
      expect(link).toHaveAttribute("href", `/item-details/${item.nftId}`);
    }
    const author = screen.getByRole("link", {
      name: `Author of ${item.title}`,
    });
    expect(author).toHaveAttribute("href", `/author/${item.authorId}`);
    expect(within(author).getByAltText("")).toHaveAttribute(
      "src",
      item.authorImage
    );
    expect(screen.getByText(`${item.price} ETH`)).toBeInTheDocument();
    expect(screen.getByText(String(item.likes))).toBeInTheDocument();
  }
});

test("shows a retry for an invalid response and handles an empty feed", async () => {
  axios.get
    .mockResolvedValueOnce({ data: null })
    .mockResolvedValueOnce({ data: [] });
  renderItems();

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Couldn't load items."
  );
  fireEvent.click(screen.getByRole("button", { name: "Try again" }));
  expect(await screen.findByText("No items available.")).toBeInTheDocument();
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
});

describe("auction countdowns", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2026-01-01T00:00:00Z"));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test("updates active auctions independently and hides missing or expired timers", async () => {
    const now = Date.now();
    const data = [3600000, 1500, null, 0, -1000].map((offset, index) => ({
      ...items[index],
      expiryDate: offset === null ? null : now + offset,
    }));
    axios.get.mockResolvedValueOnce({ data });
    const { unmount } = renderItems();
    const timers = () => screen.getAllByRole("timer").map((t) => t.textContent);

    await screen.findByText(items[0].title);
    expect(timers()).toEqual(["1h 0m 0s", "0h 0m 2s"]);
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    expect(timers()).toEqual(["0h 59m 59s", "0h 0m 1s"]);
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    expect(timers()).toEqual(["0h 59m 58s"]);
    unmount();
    // Let React flush its queued work before checking for leaked intervals.
    jest.advanceTimersByTime(1000);
    expect(jest.getTimerCount()).toBe(0);
  });

  test("uses wall time after a paused tab and stops ticking at expiry", async () => {
    const now = Date.now();
    axios.get.mockResolvedValueOnce({
      data: [{ ...items[0], expiryDate: now + 61000 }],
    });
    renderItems();
    expect(await screen.findByRole("timer")).toHaveTextContent("0h 1m 1s");

    jest.setSystemTime(Date.now() + 59000);
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    expect(screen.getByRole("timer")).toHaveTextContent("0h 0m 1s");
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    expect(screen.queryByRole("timer")).not.toBeInTheDocument();
    expect(jest.getTimerCount()).toBe(0);
  });
});
