import React from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom";
import { MemoryRouter } from "react-router-dom";
import axios from "axios";
import TopSellers from "./TopSellers";

jest.mock("axios", () => ({ get: jest.fn() }));

const sellers = Array.from({ length: 12 }, (_, index) => ({
  id: index + 1,
  authorId: 200 - index,
  authorName: `Artist ${index}`,
  authorImage: `/artist-${index}.jpg`,
  price: index / 10,
}));

function renderSellers() {
  return render(
    <MemoryRouter>
      <TopSellers />
    </MemoryRouter>
  );
}

test("replaces loading placeholders with ranked sellers and both profile links", async () => {
  axios.get.mockResolvedValueOnce({ data: sellers });
  renderSellers();

  expect(axios.get).toHaveBeenCalledWith(
    "https://us-central1-nft-cloud-functions.cloudfunctions.net/topSellers",
    expect.any(Object)
  );
  const status = screen.getByRole("status", { name: "Loading top sellers" });
  expect(
    within(status).getAllByRole("listitem", { hidden: true })
  ).toHaveLength(12);
  expect(screen.queryByRole("link")).not.toBeInTheDocument();

  const rows = await screen.findAllByRole("listitem");
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
  expect(rows).toHaveLength(12);
  sellers.forEach((seller, index) => {
    const row = within(rows[index]);
    const profile = `/author/${seller.authorId}`;
    const avatar = row.getByRole("link", {
      name: `View profile of ${seller.authorName}`,
    });
    expect(avatar).toHaveAttribute("href", profile);
    expect(within(avatar).getByAltText("")).toHaveAttribute(
      "src",
      seller.authorImage
    );
    expect(row.getByText(seller.authorName)).toHaveAttribute("href", profile);
    expect(row.getByText(`${seller.price} ETH`)).toBeInTheDocument();
  });
});

test("retries a failed request and uses the returned list length", async () => {
  axios.get
    .mockRejectedValueOnce(new Error("Offline"))
    .mockResolvedValueOnce({ data: sellers.slice(0, 2) });
  renderSellers();
  fireEvent.click(await screen.findByRole("button", { name: "Try again" }));
  expect(await screen.findAllByRole("listitem")).toHaveLength(2);
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

test("shows an empty state instead of placeholder profiles", async () => {
  axios.get.mockResolvedValueOnce({ data: [] });
  renderSellers();
  expect(await screen.findByText("No sellers available.")).toBeInTheDocument();
  expect(screen.queryByRole("link")).not.toBeInTheDocument();
});

test("does not render a broken author link for malformed results", async () => {
  axios.get.mockResolvedValueOnce({
    data: [{ ...sellers[0], authorId: null }],
  });
  renderSellers();
  expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't load");
  expect(screen.queryByRole("link")).not.toBeInTheDocument();
});

test("cancels the request on navigation", () => {
  axios.get.mockReturnValueOnce(new Promise(() => {}));
  const { unmount } = renderSellers();
  const [, { signal }] = axios.get.mock.calls[0];
  unmount();
  expect(signal.aborted).toBe(true);
});
