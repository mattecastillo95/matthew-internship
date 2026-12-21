import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import AuthorItems from "../components/author/AuthorItems";
import { NftSkeleton } from "../components/UI/NftCard";
import Skeleton from "../components/UI/Skeleton";
import useMarketplaceData from "../hooks/useMarketplaceData";
import AuthorBanner from "../images/author_banner.jpg";
import "./Author.css";

const authorsUrl =
  "https://us-central1-nft-cloud-functions.cloudfunctions.net/authors";

function FollowAuthor({ followers }) {
  const [following, setFollowing] = useState(false);
  const count = followers + (following ? 1 : 0);

  return (
    <div className="profile_follow">
      <span className="profile_follower" aria-live="polite" aria-atomic="true">
        {count} {count === 1 ? "follower" : "followers"}
      </span>
      <button
        type="button"
        className="btn-main"
        onClick={() => setFollowing((current) => !current)}
      >
        {following ? "Unfollow" : "Follow"}
      </button>
    </div>
  );
}

function WalletAddress({ address }) {
  const [status, setStatus] = useState("idle");

  useEffect(() => {
    if (status !== "copied") return;
    const timer = setTimeout(() => setStatus("idle"), 2000);
    return () => clearTimeout(timer);
  }, [status]);

  async function copyAddress() {
    setStatus("copying");
    try {
      await navigator.clipboard.writeText(address);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
  }

  return (
    <>
      <div className="wallet-row">
        <span id="wallet" className="profile_wallet" title={address}>
          {address}
        </span>
        <button
          id="btn_copy"
          type="button"
          title="Copy wallet address"
          disabled={status === "copying"}
          onClick={copyAddress}
        >
          {status === "copied" ? "Copied!" : "Copy"}
        </button>
      </div>
      <div className="wallet-feedback" role="status">
        {status === "copied" && (
          <span className="visually-hidden">Wallet address copied.</span>
        )}
        {status === "failed" && (
          <>
            Copy unavailable. Select the full address below.
            <input
              aria-label="Full wallet address"
              readOnly
              value={address}
              onFocus={(event) => event.target.select()}
            />
          </>
        )}
      </div>
    </>
  );
}

function Profile({ author }) {
  const { authorName, authorImage, tag, address, followers } = author;

  return (
    <>
      <div className="d_profile de-flex">
        <div className="profile_avatar">
          <img src={authorImage} alt={authorName} />
          <i className="fa fa-check" aria-hidden="true"></i>
          <div className="profile_name">
            <h4>{authorName}</h4>
            <span className="profile_username">@{tag}</span>
            <WalletAddress address={address} />
          </div>
        </div>
        <FollowAuthor followers={followers} />
      </div>
      <AuthorItems author={author} />
    </>
  );
}

function ProfileSkeleton() {
  return (
    <div role="status" aria-label="Loading seller profile">
      <div className="d_profile de-flex" aria-hidden="true">
        <div className="profile_avatar">
          <Skeleton width="150px" height="150px" borderRadius="50%" />
          <div className="profile_name">
            <Skeleton width="160px" height="24px" />
            <Skeleton width="100px" height="16px" />
            <Skeleton width="100%" height="20px" />
          </div>
        </div>
        <div className="profile_follow">
          <Skeleton width="100px" height="16px" />
          <Skeleton width="132px" height="40px" borderRadius="6px" />
        </div>
      </div>
      <div className="row" aria-hidden="true">
        {Array.from({ length: 8 }, (_, index) => (
          <div className="col-lg-3 col-sm-6" key={index}>
            <NftSkeleton />
          </div>
        ))}
      </div>
    </div>
  );
}

function AuthorContent({ authorId }) {
  const url = /^\d+$/.test(authorId)
    ? `${authorsUrl}?author=${authorId}`
    : null;
  const { data, failed, retry } = useMarketplaceData(url, Boolean);

  if (failed) {
    return (
      <div className="text-center" role="alert">
        <p>Couldn't load this seller.</p>
        <button type="button" className="btn-main" onClick={retry}>
          Try again
        </button>
      </div>
    );
  }

  if (url && !data) return <ProfileSkeleton />;

  if (
    String(data?.authorId) !== authorId ||
    !Array.isArray(data?.nftCollection)
  ) {
    return (
      <div className="text-center" role="alert">
        <p>This seller could not be found.</p>
        <Link to="/">Back to home</Link>
      </div>
    );
  }

  return <Profile key={authorId} author={data} />;
}

export default function Author() {
  // Starter links without an ID still open Monica Lucas's profile.
  const { authorId = "83937449" } = useParams();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [authorId]);

  return (
    <div id="wrapper">
      <div className="no-bottom no-top" id="content">
        <div id="top"></div>
        <section
          id="profile_banner"
          className="text-light"
          style={{ background: `url(${AuthorBanner}) top` }}
        ></section>
        <section className="author-page" aria-label="Seller profile">
          <div className="container">
            <AuthorContent authorId={authorId} />
          </div>
        </section>
      </div>
    </div>
  );
}
