import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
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
  ownerName: "Stacy Long",
  ownerId: 90432259,
  creatorName: "Nicholas Daniels",
  creatorId: 87818782,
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
  };
  axios.get
    .mockResolvedValueOnce({ data: cartoonism })
    .mockResolvedValueOnce({ data: abstraction });
  renderPage();

  expect(await screen.findByText("Cartoonism #942")).toBeInTheDocument();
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
    "/author/87818782"
  );

  fireEvent.click(screen.getByText("Open Abstraction"));
  expect(screen.queryByText("Cartoonism #942")).not.toBeInTheDocument();
  expect(await screen.findByText("Abstraction #942")).toBeInTheDocument();
  expect(screen.getByAltText("Abstraction #942")).toHaveAttribute(
    "src",
    abstraction.nftImage
  );
  expect(axios.get.mock.calls.map(([, options]) => options.params.nftId)).toEqual(
    ["33988060", "39924405"]
  );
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

test("keeps the original preview available for starter links without an ID", () => {
  renderPage("/item-details");
  expect(screen.getByText("Rainbow Style #194")).toBeInTheDocument();
  expect(axios.get).not.toHaveBeenCalled();
});
