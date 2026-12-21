import React from "react";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom";
import { Link, MemoryRouter, Route, Routes } from "react-router-dom";
import axios from "axios";
import ItemDetails from "./ItemDetails";

jest.mock("axios", () => ({ get: jest.fn() }));

const cartoonism = {
  id: 20,
  nftId: 33988060,
  title: "Cartoonism",
  tag: 942,
  nftImage: "/cartoonism.jpg",
  description: "A collection of illustrated animals.",
  views: 468,
  likes: 234,
  ownerName: "Stacy Long",
  ownerImage: "/stacy.jpg",
  ownerId: 90432259,
  creatorName: "Nicholas Daniels",
  creatorImage: "/nicholas.jpg",
  creatorId: 55757699,
  price: 0.29,
};

beforeEach(() => {
  jest.spyOn(window, "scrollTo").mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

function renderPage(path = "/item-details/33988060") {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Link to="/item-details/39924405">Open Abstraction</Link>
      <Routes>
        <Route path="/item-details/:nftId" element={<ItemDetails />} />
        <Route path="/item-details" element={<ItemDetails />} />
      </Routes>
    </MemoryRouter>
  );
}

test("loads the requested NFT directly and replaces it on a route change", async () => {
  const abstraction = {
    ...cartoonism,
    nftId: 39924405,
    title: "Abstraction",
    nftImage: "/abstraction.jpg",
    ownerName: "Monica Lucas",
    ownerId: 83937449,
    ownerImage: "/monica.jpg",
    creatorName: "Jimmy Wright",
    creatorId: 87818782,
    creatorImage: "/jimmy.jpg",
  };
  axios.get
    .mockResolvedValueOnce({ data: cartoonism })
    .mockResolvedValueOnce({ data: abstraction });
  renderPage();

  expect(
    screen.getByRole("status", { name: "Loading NFT" })
  ).toBeInTheDocument();
  expect(axios.get).toHaveBeenCalledWith(
    "https://us-central1-nft-cloud-functions.cloudfunctions.net/itemDetails",
    expect.objectContaining({ params: { nftId: "33988060" } })
  );
  expect(await screen.findByText("Cartoonism #942")).toBeInTheDocument();
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
  expect(screen.getByText(cartoonism.description)).toBeInTheDocument();
  expect(screen.getByText("468")).toContainElement(
    screen.getByLabelText("Views")
  );
  expect(screen.getByText("234")).toContainElement(
    screen.getByLabelText("Likes")
  );
  expect(screen.getByText("0.29")).toBeInTheDocument();
  expect(screen.getByAltText("ETH")).toBeInTheDocument();
  for (const role of ["owner", "creator"]) {
    const avatar = screen.getByRole("link", {
      name: `View profile of ${cartoonism[role + "Name"]}`,
    });
    expect(avatar).toHaveAttribute(
      "href",
      `/author/${cartoonism[role + "Id"]}`
    );
    expect(within(avatar).getByAltText("")).toHaveAttribute(
      "src",
      cartoonism[role + "Image"]
    );
  }
  expect(screen.getByAltText("Cartoonism #942")).toHaveAttribute(
    "src",
    cartoonism.nftImage
  );
  expect(screen.getByText("Stacy Long")).toHaveAttribute(
    "href",
    "/author/90432259"
  );
  expect(screen.getByText("Nicholas Daniels")).toHaveAttribute(
    "href",
    "/author/55757699"
  );

  fireEvent.click(screen.getByText("Open Abstraction"));
  expect(screen.queryByText("Cartoonism #942")).not.toBeInTheDocument();
  expect(await screen.findByText("Abstraction #942")).toBeInTheDocument();
  expect(screen.getByText("Jimmy Wright")).toHaveAttribute(
    "href",
    "/author/87818782"
  );
  expect(screen.getByText("Monica Lucas")).toHaveAttribute(
    "href",
    "/author/83937449"
  );
  expect(screen.getByAltText("Abstraction #942")).toHaveAttribute(
    "src",
    abstraction.nftImage
  );
  expect(
    axios.get.mock.calls.map(([, options]) => options.params.nftId)
  ).toEqual(["33988060", "39924405"]);
});

test("cancels the prior request and rejects a response for the wrong ID", async () => {
  axios.get
    .mockReturnValueOnce(new Promise(() => {}))
    .mockResolvedValueOnce({ data: cartoonism });
  renderPage();
  const [, { signal }] = axios.get.mock.calls[0];

  fireEvent.click(screen.getByText("Open Abstraction"));
  expect(signal.aborted).toBe(true);
  expect(await screen.findByRole("alert")).toHaveTextContent("not be found");
  expect(screen.queryByText("Cartoonism #942")).not.toBeInTheDocument();
});

test("retries a failed request for the same NFT", async () => {
  axios.get
    .mockRejectedValueOnce(new Error("Offline"))
    .mockResolvedValueOnce({ data: cartoonism });
  renderPage();
  fireEvent.click(await screen.findByRole("button", { name: "Try again" }));
  expect(await screen.findByText("Cartoonism #942")).toBeInTheDocument();
});

test.each(["/item-details", "/item-details/abc"])(
  "gives a way back to Explore without loading a sample NFT for %s",
  (path) => {
    renderPage(path);
    expect(screen.getByRole("alert")).toHaveTextContent("not be found");
    expect(screen.getByRole("link", { name: "Explore items" })).toHaveAttribute(
      "href",
      "/explore"
    );
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
    expect(axios.get).not.toHaveBeenCalled();
  }
);

test("an incomplete response cannot link to an unrelated profile", async () => {
  axios.get.mockResolvedValueOnce({ data: { ...cartoonism, ownerId: null } });
  renderPage();
  expect(await screen.findByRole("alert")).toHaveTextContent("Could not load");
  expect(screen.queryByText("Stacy Long")).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
});

test("zero likes, views and price are valid", async () => {
  axios.get.mockResolvedValueOnce({
    data: { ...cartoonism, likes: 0, views: 0, price: 0 },
  });
  renderPage();
  expect(await screen.findAllByText("0")).toHaveLength(3);
});

test("a late response cannot overwrite a newer NFT with the same title", async () => {
  let finishFirst;
  axios.get
    .mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finishFirst = resolve;
        })
    )
    .mockResolvedValueOnce({
      data: { ...cartoonism, nftId: 39924405, tag: 123 },
    });
  renderPage();
  fireEvent.click(screen.getByText("Open Abstraction"));
  await screen.findByText("Cartoonism #123");
  await act(async () => finishFirst({ data: cartoonism }));
  expect(screen.getByText("Cartoonism #123")).toBeInTheDocument();
  expect(screen.queryByText("Cartoonism #942")).not.toBeInTheDocument();
});
