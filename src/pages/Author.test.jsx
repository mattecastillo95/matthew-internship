import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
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
