import React, { useEffect, useState } from "react";
import axios from "axios";
import { Link, useParams } from "react-router-dom";
import Skeleton from "../components/UI/Skeleton";
import EthImage from "../images/ethereum.svg";
import "./ItemDetails.css";

const itemDetailsUrl =
  "https://us-central1-nft-cloud-functions.cloudfunctions.net/itemDetails";

function ItemAuthor({ label, name, image, id }) {
  const url = `/author/${id}`;

  return (
    <div className="item-credit">
      <h6>{label}</h6>
      <div className="item_author">
        <div className="author_list_pp">
          <Link to={url} aria-label={`View profile of ${name}`}>
            <img src={image} alt="" />
            <i className="fa fa-check" aria-hidden="true"></i>
          </Link>
        </div>
        <div className="author_list_info">
          <Link to={url}>{name}</Link>
        </div>
      </div>
    </div>
  );
}

function ItemSkeleton() {
  return (
    <div className="row" role="status" aria-label="Loading NFT">
      <div className="col-md-6" aria-hidden="true">
        <div className="item-artwork">
          <Skeleton width="100%" height="100%" borderRadius="8px" />
        </div>
      </div>
      <div className="col-md-6" aria-hidden="true">
        <div className="item_info">
          <Skeleton width="75%" height="44px" />
          <div className="d-flex gap-2 mt-3 mb-4">
            <Skeleton width="80px" height="30px" />
            <Skeleton width="80px" height="30px" />
          </div>
          <div className="d-grid gap-2 mb-4">
            <Skeleton width="100%" height="16px" />
            <Skeleton width="100%" height="16px" />
            <Skeleton width="65%" height="16px" />
          </div>
          {["Owner", "Creator"].map((role) => (
            <div key={role} className="item-credit">
              <Skeleton width="60px" height="16px" />
              <div className="item_author mt-3">
                <Skeleton width="50px" height="50px" borderRadius="50%" />
                <Skeleton width="130px" height="16px" />
              </div>
            </div>
          ))}
          <Skeleton width="45px" height="16px" />
          <div className="mt-3">
            <Skeleton width="100px" height="32px" />
          </div>
        </div>
      </div>
    </div>
  );
}

function ItemContent({ item }) {
  const title = `${item.title} #${item.tag}`;

  return (
    <div className="row">
      <div className="col-md-6">
        <div className="item-artwork">
          <img
            src={item.nftImage}
            className="img-rounded nft-image"
            alt={title}
          />
        </div>
      </div>
      <div className="col-md-6">
        <div className="item_info">
          <h2>{title}</h2>
          <div className="item_info_counts">
            <div className="item_info_views">
              <i className="fa fa-eye" role="img" aria-label="Views"></i>
              {item.views}
            </div>
            <div className="item_info_like">
              <i className="fa fa-heart" role="img" aria-label="Likes"></i>
              {item.likes}
            </div>
          </div>
          <p>{item.description}</p>
          <ItemAuthor
            label="Owner"
            name={item.ownerName}
            image={item.ownerImage}
            id={item.ownerId}
          />
          <ItemAuthor
            label="Creator"
            name={item.creatorName}
            image={item.creatorImage}
            id={item.creatorId}
          />
          <h6>Price</h6>
          <div className="nft-item-price">
            <img src={EthImage} alt="ETH" />
            <span>{item.price}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function hasItemDetails(item) {
  return (
    [
      item.title,
      item.description,
      item.nftImage,
      item.ownerName,
      item.ownerImage,
      item.creatorName,
      item.creatorImage,
    ].every((value) => typeof value === "string" && value.trim()) &&
    /^\d+$/.test(item.ownerId) &&
    /^\d+$/.test(item.creatorId) &&
    [item.tag, item.views, item.likes, item.price].every(Number.isFinite)
  );
}

function ItemById({ nftId }) {
  const [item, setItem] = useState(null);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!/^\d+$/.test(nftId)) {
      setError("missing");
      return;
    }

    const controller = new AbortController();
    const { signal } = controller;
    async function loadItem() {
      setError(null);
      try {
        const { data } = await axios.get(itemDetailsUrl, {
          params: { nftId },
          signal,
          timeout: 15000,
        });
        if (signal.aborted) return;
        if (String(data?.nftId) !== nftId) {
          setError("missing");
          return;
        }
        if (!hasItemDetails(data)) {
          setError("failed");
          return;
        }
        setItem(data);
      } catch (err) {
        if (!signal.aborted) {
          setError(err.response?.status === 404 ? "missing" : "failed");
        }
      }
    }

    loadItem();
    return () => controller.abort();
  }, [nftId, attempt]);

  if (error) {
    return (
      <div className="text-center" role="alert">
        {error === "missing" ? (
          <p>This NFT could not be found.</p>
        ) : (
          <>
            <p>Could not load this NFT.</p>
            <button
              type="button"
              className="btn-main mb-3"
              onClick={() => setAttempt(attempt + 1)}
            >
              Try again
            </button>
          </>
        )}
        <Link className="d-block" to="/explore">
          Explore items
        </Link>
      </div>
    );
  }

  return item ? <ItemContent item={item} /> : <ItemSkeleton />;
}

export default function ItemDetails() {
  const { nftId } = useParams();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [nftId]);

  return (
    <div id="wrapper">
      <div className="no-bottom no-top" id="content">
        <div id="top"></div>
        <section
          className="item-details mt90 sm-mt-0"
          aria-label="Item details"
        >
          <div className="container">
            <ItemById key={nftId} nftId={nftId} />
          </div>
        </section>
      </div>
    </div>
  );
}
