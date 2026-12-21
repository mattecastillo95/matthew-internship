import React, { useState } from "react";
import useMarketplaceData from "../../hooks/useMarketplaceData";
import { NftCard, NftSkeleton } from "../UI/NftCard";
import "./ExploreItems.css";

const exploreUrl =
  "https://us-central1-nft-cloud-functions.cloudfunctions.net/explore";
const initialCount = 8;
const pageSize = 4;

function isItemList(data) {
  return (
    Array.isArray(data) &&
    data.every(
      (item) =>
        /^\d+$/.test(item?.nftId) &&
        /^\d+$/.test(item.authorId) &&
        typeof item.title === "string" &&
        typeof item.nftImage === "string" &&
        typeof item.authorImage === "string" &&
        Number.isFinite(item.price) &&
        Number.isFinite(item.likes)
    )
  );
}

function resolveAuthor(item, items) {
  // Explore returns the seller's list ID (1) for Teal Ocean. The same
  // seller appears elsewhere in the feed with her working profile ID.
  if (item.authorId !== 1) return item;
  const owner = items.find(
    (other) => other.authorId !== 1 && other.authorImage === item.authorImage
  );
  return owner ? { ...item, authorId: owner.authorId } : item;
}

function ExploreResults({ filter }) {
  const [visibleCount, setVisibleCount] = useState(initialCount);
  const url = filter ? `${exploreUrl}?filter=${filter}` : exploreUrl;
  const { data: items, failed, retry } = useMarketplaceData(url, isItemList);

  if (failed) {
    return (
      <div className="text-center" role="alert">
        <p>Couldn't load items.</p>
        <button type="button" className="btn-main" onClick={retry}>
          Try again
        </button>
      </div>
    );
  }

  if (!items) {
    return (
      <div className="row" role="status" aria-label="Loading items">
        {Array.from({ length: initialCount }, (_, index) => (
          <div key={index} className="col-lg-3 col-sm-6" aria-hidden="true">
            <NftSkeleton />
          </div>
        ))}
      </div>
    );
  }

  if (!items.length) return <p className="text-center">No items available.</p>;

  const visibleItems = items.slice(0, visibleCount);
  return (
    <>
      <div className="row">
        {visibleItems.map((item) => (
          <div className="col-lg-3 col-sm-6" key={item.nftId} data-aos="fade">
            <NftCard item={resolveAuthor(item, items)} />
          </div>
        ))}
      </div>
      <p className="visually-hidden" role="status">
        Showing {visibleItems.length} of {items.length} items
      </p>
      {visibleCount < items.length && (
        <div className="text-center">
          <button
            type="button"
            id="loadmore"
            className="btn-main lead"
            onClick={() => setVisibleCount((count) => count + pageSize)}
          >
            Load more
          </button>
        </div>
      )}
    </>
  );
}

export default function ExploreItems() {
  const [filter, setFilter] = useState("");

  return (
    <div className="explore-items col-12">
      <select
        id="filter-items"
        aria-label="Sort items"
        value={filter}
        onChange={(event) => setFilter(event.target.value)}
      >
        <option value="">Default</option>
        <option value="price_low_to_high">Price, Low to High</option>
        <option value="price_high_to_low">Price, High to Low</option>
        <option value="likes_high_to_low">Most liked</option>
      </select>
      <ExploreResults key={filter} filter={filter} />
    </div>
  );
}
