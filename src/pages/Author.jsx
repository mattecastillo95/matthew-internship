import React, { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import AuthorItems from "../components/author/AuthorItems";
import Skeleton from "../components/UI/Skeleton";
import useMarketplaceData from "../hooks/useMarketplaceData";
import AuthorBanner from "../images/author_banner.jpg";

const authorsUrl =
  "https://us-central1-nft-cloud-functions.cloudfunctions.net/authors";

function Profile({ author }) {
  const { authorName, authorImage, tag, address, followers } = author;

  return (
    <>
      <div className="d_profile de-flex">
        <div className="de-flex-col">
          <div className="profile_avatar">
            <img src={authorImage} alt={authorName} />
            <i className="fa fa-check" aria-hidden="true"></i>
            <div className="profile_name">
              <h4>
                {authorName}
                <span className="profile_username">@{tag}</span>
                <span id="wallet" className="profile_wallet" title={address}>
                  {address}
                </span>
                <button id="btn_copy" title="Copy Text">
                  Copy
                </button>
              </h4>
            </div>
          </div>
        </div>
        <div className="profile_follow de-flex">
          <div className="de-flex-col">
            <div className="profile_follower">{followers} followers</div>
            <Link to="#" className="btn-main">
              Follow
            </Link>
          </div>
        </div>
      </div>
      <AuthorItems author={author} />
    </>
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

  if (url && !data) {
    return (
      <div role="status" aria-label="Loading seller profile">
        <Skeleton width="150px" height="150px" borderRadius="50%" />
        <Skeleton width="200px" height="24px" />
      </div>
    );
  }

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

  return <Profile author={data} />;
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
        <section aria-label="Seller profile">
          <div className="container">
            <AuthorContent authorId={authorId} />
          </div>
        </section>
      </div>
    </div>
  );
}
