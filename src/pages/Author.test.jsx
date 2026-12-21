import React from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom";
import { Link, MemoryRouter, Route, Routes } from "react-router-dom";
import axios from "axios";
import Author from "./Author";

jest.mock("axios", () => ({ get: jest.fn() }));

const author = {
  authorId: 200,
  authorName: "Artist One",
  authorImage: "/avatar.jpg",
  tag: "one",
  address: "test-address",
  followers: 102,
  nftCollection: [
    {
      id: 1,
      nftId: 781,
      title: "First NFT",
      nftImage: "/art.jpg",
      price: 1,
      likes: 4,
    },
  ],
};

beforeEach(() => {
  jest.spyOn(window, "scrollTo").mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

function renderAuthor(path = "/author/200") {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Link to="/author/201">Next artist</Link>
      <Routes>
        <Route path="/author/:authorId" element={<Author />} />
      </Routes>
    </MemoryRouter>
  );
}

test("loads the selected profile and replaces its collection when the ID changes", async () => {
  const next = {
    ...author,
    authorName: "Artist Two",
    authorId: 201,
    nftCollection: [],
  };
  axios.get
    .mockResolvedValueOnce({ data: author })
    .mockResolvedValueOnce({ data: next });
  renderAuthor();
  expect(screen.getByRole("status")).toBeInTheDocument();
  expect(await screen.findByText("Artist One")).toBeInTheDocument();
  expect(screen.getByAltText("Artist One")).toHaveAttribute(
    "src",
    author.authorImage
  );
  expect(screen.getByText("@one")).toBeInTheDocument();
  expect(screen.getByText("102 followers")).toBeInTheDocument();
  expect(screen.getByText("test-address")).toBeInTheDocument();
  const links = screen.getAllByRole("link", { name: "First NFT" });
  expect(links).toHaveLength(2);
  for (const link of links) {
    expect(link).toHaveAttribute("href", "/item-details/781");
  }
  fireEvent.click(screen.getByText("Next artist"));
  expect(screen.queryByText("Artist One")).not.toBeInTheDocument();
  expect(await screen.findByText("Artist Two")).toBeInTheDocument();
  expect(screen.queryByText("First NFT")).not.toBeInTheDocument();
  expect(axios.get.mock.calls.map(([url]) => url)).toEqual([
    "https://us-central1-nft-cloud-functions.cloudfunctions.net/authors?author=200",
    "https://us-central1-nft-cloud-functions.cloudfunctions.net/authors?author=201",
  ]);
});

test("rejects an unrelated author instead of showing the wrong profile", async () => {
  axios.get.mockResolvedValueOnce({ data: author });
  renderAuthor("/author/201");
  expect(await screen.findByRole("alert")).toHaveTextContent("not be found");
  expect(screen.queryByText("Artist One")).not.toBeInTheDocument();
});

test("skips requests for invalid IDs", () => {
  renderAuthor("/author/invalid");
  expect(screen.getByRole("alert")).toHaveTextContent("not be found");
  expect(axios.get).not.toHaveBeenCalled();
});

test("shows a loading status before displaying the collection with its owner", async () => {
  axios.get.mockResolvedValueOnce({ data: author });
  renderAuthor();
  const loading = screen.getByRole("status", {
    name: "Loading seller profile",
  });
  expect(loading).toBeInTheDocument();
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
  await screen.findByText(author.authorName);
  expect(loading).not.toBeInTheDocument();
  const owner = screen.getByRole("link", { name: "Author of First NFT" });
  expect(owner).toHaveAttribute("href", "/author/200");
  expect(within(owner).getByAltText("")).toHaveAttribute(
    "src",
    author.authorImage
  );
});

test("Follow and Unfollow adjust the count locally and reset on a new profile", async () => {
  axios.get
    .mockResolvedValueOnce({ data: { ...author, followers: 632 } })
    .mockResolvedValueOnce({
      data: { ...author, authorId: 201, followers: 20 },
    });
  renderAuthor();
  await screen.findByText("632 followers");
  const follow = () =>
    fireEvent.click(screen.getByRole("button", { name: "Follow" }));
  follow();
  expect(screen.getByText("633 followers")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Unfollow" }));
  expect(screen.getByText("632 followers")).toBeInTheDocument();
  follow();
  expect(axios.get).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByText("Next artist"));
  expect(await screen.findByText("20 followers")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Follow" })).toBeInTheDocument();
});

test("reloading a profile restores its original follower count", async () => {
  axios.get.mockResolvedValue({ data: author });
  const { unmount } = renderAuthor();
  fireEvent.click(await screen.findByRole("button", { name: "Follow" }));
  expect(screen.getByText("103 followers")).toBeInTheDocument();
  unmount();
  renderAuthor();
  expect(await screen.findByText("102 followers")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Follow" })).toBeInTheDocument();
});

describe("copying the wallet address", () => {
  const original = Object.getOwnPropertyDescriptor(navigator, "clipboard");
  const address = "FES".repeat(35);

  afterEach(() => {
    if (original) Object.defineProperty(navigator, "clipboard", original);
    else delete navigator.clipboard;
  });

  test("copies the full address and confirms success", async () => {
    const writeText = jest.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    axios.get.mockResolvedValueOnce({ data: { ...author, address } });
    renderAuthor();
    fireEvent.click(await screen.findByRole("button", { name: "Copy" }));
    expect(await screen.findByText("Copied!")).toBeInTheDocument();
    expect(writeText).toHaveBeenCalledWith(address);
  });

  test("offers manual selection if clipboard access fails", async () => {
    const writeText = jest.fn().mockRejectedValue(new Error("Unavailable"));
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    axios.get.mockResolvedValueOnce({ data: { ...author, address } });
    renderAuthor();
    fireEvent.click(await screen.findByRole("button", { name: "Copy" }));
    const fallback = await screen.findByRole("textbox", {
      name: "Full wallet address",
    });
    expect(fallback).toHaveValue(address);
    fireEvent.focus(fallback);
    expect(fallback.selectionStart).toBe(0);
    expect(fallback.selectionEnd).toBe(address.length);
    expect(screen.queryByText("Copied!")).not.toBeInTheDocument();
  });
});

test("retries the same author after a request failure", async () => {
  axios.get
    .mockRejectedValueOnce(new Error("Offline"))
    .mockResolvedValueOnce({ data: author });
  renderAuthor();
  fireEvent.click(await screen.findByRole("button", { name: "Try again" }));
  expect(await screen.findByText("Artist One")).toBeInTheDocument();
  expect(axios.get.mock.calls[1][0]).toBe(axios.get.mock.calls[0][0]);
});
