import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Skeleton from "../UI/Skeleton";
import CarouselSection from "./CarouselSection";
import "./NewItems.css";

const newItemsUrl =
  "https://us-central1-nft-cloud-functions.cloudfunctions.net/newItems";

function Countdown({ expiryDate }) {
  const [now, setNow] = useState(Date.now);
  const remaining = Math.ceil((expiryDate - now) / 1000);
  const active = Number.isFinite(expiryDate) && remaining > 0;

  useEffect(() => {
    if (!active) return;

    // Read the clock on each tick so a background tab doesn't lose time.
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [active]);

  if (!active) return null;

  const hours = Math.floor(remaining / 3600);
  const minutes = Math.floor((remaining % 3600) / 60);
  const seconds = remaining % 60;

  return (
    <div className="de_countdown" role="timer">
      {hours}h {minutes}m {seconds}s
    </div>
  );
}

function ItemCard({ item }) {
  const {
    title,
    nftId,
    nftImage,
    authorId,
    authorImage,
    price,
    likes,
    expiryDate,
  } = item;
  const itemUrl = `/item-details/${nftId}`;

  return (
    <div className="nft__item">
      <div className="author_list_pp">
        <Link to={`/author/${authorId}`} aria-label={`Author of ${title}`}>
          <img src={authorImage} alt="" />
          <i className="fa fa-check" aria-hidden="true"></i>
        </Link>
      </div>
      <Countdown expiryDate={expiryDate} />
      <div className="nft__item_wrap">
        <Link to={itemUrl}>
          <img src={nftImage} className="nft__item_preview" alt={title} />
        </Link>
      </div>
      <div className="nft__item_info">
        <Link to={itemUrl}>
          <h4>{title}</h4>
        </Link>
        <div className="nft__item_price">{price} ETH</div>
        <div className="nft__item_like">
          <i className="fa fa-heart" role="img" aria-label="Likes"></i>
          <span>{likes}</span>
        </div>
      </div>
    </div>
  );
}

function ItemSkeleton() {
  return (
    <div className="nft__item">
      <div className="author_list_pp">
        <Skeleton width="50px" height="50px" borderRadius="50%" />
      </div>
      <div className="nft__item_wrap">
        <Skeleton width="100%" height="85%" borderRadius="8px" />
      </div>
      <div className="nft__item_info">
        <Skeleton width="65%" height="16px" />
        <div className="d-flex justify-content-between mt-3">
          <Skeleton width="30%" height="14px" />
          <Skeleton width="15%" height="14px" />
        </div>
      </div>
    </div>
  );
}

export default function NewItems() {
  return (
    <CarouselSection
      id="section-items"
      title="New Items"
      noun="item"
      url={newItemsUrl}
      Card={ItemCard}
      Placeholder={ItemSkeleton}
    />
  );
}
