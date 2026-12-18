import React, { useEffect, useState } from "react";
import axios from "axios";
import { Link, useParams } from "react-router-dom";
import Skeleton from "../components/UI/Skeleton";
import EthImage from "../images/ethereum.svg";
import AuthorImage from "../images/author_thumbnail.jpg";
import nftImage from "../images/nftImage.jpg";

const itemDetailsUrl =
  "https://us-central1-nft-cloud-functions.cloudfunctions.net/itemDetails";

// The starter cards outside Hot Collections still link to /item-details without an ID.
const previewItem = {
  title: "Rainbow Style",
  tag: 194,
  nftImage,
  views: 100,
  likes: 74,
  description:
    "doloremque laudantium, totam rem aperiam, eaque ipsa quae ab illo inventore veritatis et quasi architecto beatae vitae dicta sunt explicabo.",
  ownerName: "Monica Lucas",
  ownerImage: AuthorImage,
  creatorName: "Monica Lucas",
  creatorImage: AuthorImage,
  price: 1.85,
};

function ItemAuthor({ name, image, id }) {
  const url = id ? `/author/${id}` : "/author";
  return (
    <div className="item_author">
      <div className="author_list_pp">
        <Link to={url} aria-label={`View profile of ${name}`}>
          <img className="lazy" src={image} alt="" />
          <i className="fa fa-check" aria-hidden="true"></i>
        </Link>
      </div>
      <div className="author_list_info">
        <Link to={url}>{name}</Link>
      </div>
    </div>
  );
}

function ItemContent({ item }) {
  const title = `${item.title} #${item.tag}`;

  return (
    <div className="row">
      <div className="col-md-6 text-center">
        <img
          src={item.nftImage}
          className="img-fluid img-rounded mb-sm-30 nft-image"
          alt={title}
        />
      </div>
      <div className="col-md-6">
        <div className="item_info">
          <h2>{title}</h2>
          <div className="item_info_counts">
            <div className="item_info_views">
              <i className="fa fa-eye" aria-hidden="true"></i>
              {item.views}
            </div>
            <div className="item_info_like">
              <i className="fa fa-heart" aria-hidden="true"></i>
              {item.likes}
            </div>
          </div>
          <p>{item.description}</p>
          <div className="d-flex flex-row">
            <div className="mr40">
              <h6>Owner</h6>
              <ItemAuthor
                name={item.ownerName}
                image={item.ownerImage}
                id={item.ownerId}
              />
            </div>
          </div>
          <div className="de_tab tab_simple">
            <div className="de_tab_content">
              <h6>Creator</h6>
              <ItemAuthor
                name={item.creatorName}
                image={item.creatorImage}
                id={item.creatorId}
              />
            </div>
            <div className="spacer-40"></div>
            <h6>Price</h6>
            <div className="nft-item-price">
              <img src={EthImage} alt="ETH" />
              <span>{item.price}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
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
        <Link className="d-block" to="/">
          Back to home
        </Link>
      </div>
    );
  }

  if (!item) {
    return (
      <div className="row" role="status" aria-label="Loading NFT">
        <div className="col-md-6">
          <Skeleton
            width="100%"
            height="min(80vw, 500px)"
            borderRadius="10px"
          />
        </div>
        <div className="col-md-6">
          <Skeleton width="70%" height="36px" />
          <Skeleton width="35%" height="26px" />
          <Skeleton width="100%" height="90px" />
        </div>
      </div>
    );
  }

  return <ItemContent item={item} />;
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
        <section className="mt90 sm-mt-0">
          <div className="container">
            {nftId ? (
              <ItemById key={nftId} nftId={nftId} />
            ) : (
              <ItemContent item={previewItem} />
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
