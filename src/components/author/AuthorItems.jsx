import React from "react";
import { NftCard } from "../UI/NftCard";

export default function AuthorItems({ author }) {
  const { authorId, authorImage, nftCollection } = author;

  if (!nftCollection.length) {
    return <p>This seller has no items available.</p>;
  }

  return (
    <div className="row">
      {nftCollection.map((item) => (
        <div className="col-lg-3 col-sm-6" key={item.id}>
          <NftCard item={{ ...item, authorId, authorImage }} />
        </div>
      ))}
    </div>
  );
}
