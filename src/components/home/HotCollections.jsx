import React from "react";
import { Link } from "react-router-dom";
import Skeleton from "../UI/Skeleton";
import CarouselSection from "./CarouselSection";
import "./HotCollections.css";

const collectionsUrl =
  "https://us-central1-nft-cloud-functions.cloudfunctions.net/hotCollections";

function CollectionCard({ item }) {
  const { title, nftId, nftImage, authorId, authorImage, code } = item;
  const itemUrl = `/item-details/${nftId}`;

  return (
    <div className="nft_coll">
      <div className="nft_wrap">
        <Link to={itemUrl}>
          <img src={nftImage} alt={title} />
        </Link>
      </div>
      <div className="nft_coll_pp">
        <Link to={`/author/${authorId}`} aria-label={`Author of ${title}`}>
          <img src={authorImage} alt="" />
        </Link>
        <i className="fa fa-check" aria-hidden="true"></i>
      </div>
      <div className="nft_coll_info">
        <Link to={itemUrl}>
          <h4>{title}</h4>
        </Link>
        <span>ERC-{code}</span>
      </div>
    </div>
  );
}

function CollectionSkeleton() {
  return (
    <div className="nft_coll">
      <div className="nft_wrap">
        <Skeleton width="100%" height="100%" />
      </div>
      <div className="nft_coll_pp">
        <Skeleton width="60px" height="60px" borderRadius="50%" />
      </div>
      <div className="nft_coll_info">
        <Skeleton width="45%" height="16px" />
        <Skeleton width="25%" height="14px" />
      </div>
    </div>
  );
}

export default function HotCollections() {
  return (
    <CarouselSection
      id="section-collections"
      title="Hot Collections"
      noun="collection"
      url={collectionsUrl}
      Card={CollectionCard}
      Placeholder={CollectionSkeleton}
    />
  );
}
