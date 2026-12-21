import React from "react";
import { Link } from "react-router-dom";
import useMarketplaceData from "../../hooks/useMarketplaceData";
import Skeleton from "../UI/Skeleton";
import "./TopSellers.css";

const topSellersUrl =
  "https://us-central1-nft-cloud-functions.cloudfunctions.net/topSellers";

function isSellerList(data) {
  return (
    Array.isArray(data) &&
    data.every(
      (seller) =>
        seller?.id != null &&
        /^\d+$/.test(seller.authorId) &&
        typeof seller.authorName === "string" &&
        seller.authorName.trim() &&
        typeof seller.authorImage === "string" &&
        seller.authorImage.trim() &&
        Number.isFinite(seller.price)
    )
  );
}

function Seller({ seller }) {
  const { authorId, authorName, authorImage, price } = seller;
  const profileUrl = `/author/${authorId}`;

  return (
    <li>
      <div className="author_list_pp">
        <Link to={profileUrl} aria-label={`View profile of ${authorName}`}>
          <img className="pp-author" src={authorImage} alt="" />
          <i className="fa fa-check" aria-hidden="true"></i>
        </Link>
      </div>
      <div className="author_list_info">
        <Link to={profileUrl}>{authorName}</Link>
        <span>{price} ETH</span>
      </div>
    </li>
  );
}

function SellerSkeletons() {
  return (
    <div role="status" aria-label="Loading top sellers">
      <ol className="author_list" aria-hidden="true">
        {Array.from({ length: 12 }, (_, index) => (
          <li key={index}>
            <div className="author_list_pp">
              <Skeleton width="50px" height="50px" borderRadius="50%" />
            </div>
            <div className="author_list_info">
              <Skeleton width="75%" height="16px" />
              <Skeleton width="40%" height="12px" />
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

export default function TopSellers() {
  const {
    data: sellers,
    failed,
    retry,
  } = useMarketplaceData(topSellersUrl, isSellerList);

  return (
    <section id="section-popular" className="pb-5">
      <div className="container" data-aos="fade-left">
        <div className="text-center">
          <h2>Top Sellers</h2>
          <div className="small-border bg-color-2"></div>
        </div>
        {failed ? (
          <div role="alert" className="text-center">
            <p>Couldn't load top sellers.</p>
            <button type="button" className="btn-main" onClick={retry}>
              Try again
            </button>
          </div>
        ) : !sellers ? (
          <SellerSkeletons />
        ) : sellers.length ? (
          <ol className="author_list">
            {sellers.map((seller) => (
              <Seller key={seller.id} seller={seller} />
            ))}
          </ol>
        ) : (
          <p className="text-center">No sellers available.</p>
        )}
      </div>
    </section>
  );
}
