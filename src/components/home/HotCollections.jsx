import React, { useEffect, useState } from "react";
import axios from "axios";
import { useKeenSlider } from "keen-slider/react";
import { Link } from "react-router-dom";
import { FaAngleLeft, FaAngleRight } from "react-icons/fa";
import Skeleton from "../UI/Skeleton";
import "keen-slider/keen-slider.min.css";
import "./HotCollections.css";

const collectionsUrl =
  "https://us-central1-nft-cloud-functions.cloudfunctions.net/hotCollections";

const sliderOptions = {
  loop: true,
  slides: { perView: 1, spacing: 24 },
  breakpoints: {
    "(min-width: 576px)": { slides: { perView: 2, spacing: 24 } },
    "(min-width: 992px)": { slides: { perView: 4, spacing: 24 } },
  },
  // Keep keyboard focus out of cards beyond the visible part of the track.
  detailsChanged(slider) {
    slider.track.details?.slides.forEach(({ portion }, index) => {
      slider.slides[index].toggleAttribute("inert", portion < 0.5);
    });
  },
};

function CollectionCard({ collection }) {
  const { title, nftId, nftImage, authorId, authorImage, code } = collection;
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

function CollectionCarousel({ collections }) {
  const [sliderRef, slider] = useKeenSlider(sliderOptions);

  return (
    <div
      className="position-relative"
      role="group"
      aria-roledescription="carousel"
      aria-label="Hot Collections"
    >
      <div ref={sliderRef} className="keen-slider">
        {collections.map((collection) => (
          <div className="keen-slider__slide" key={collection.id}>
            <CollectionCard collection={collection} />
          </div>
        ))}
      </div>
      <button
        type="button"
        className="owl-prev"
        aria-label="Previous collection"
        onClick={() => slider.current.prev()}
      >
        <FaAngleLeft aria-hidden="true" />
      </button>
      <button
        type="button"
        className="owl-next"
        aria-label="Next collection"
        onClick={() => slider.current.next()}
      >
        <FaAngleRight aria-hidden="true" />
      </button>
    </div>
  );
}

function CollectionSkeletons() {
  return (
    <div className="row" role="status" aria-label="Loading collections">
      {["", "d-none d-sm-block", "d-none d-lg-block", "d-none d-lg-block"].map(
        (visibility, index) => (
          <div className={`col-sm-6 col-lg-3 ${visibility}`} key={index}>
            <div className="nft_coll" aria-hidden="true">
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
          </div>
        )
      )}
    </div>
  );
}

const HotCollections = () => {
  const [collections, setCollections] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    async function loadCollections() {
      setFailed(false);
      try {
        const { data } = await axios.get(collectionsUrl, {
          signal,
          timeout: 15000,
        });
        if (!Array.isArray(data)) {
          throw new Error("Unexpected collections response");
        }
        if (!signal.aborted) {
          setCollections(data);
        }
      } catch {
        if (!signal.aborted) {
          setFailed(true);
        }
      }
    }

    loadCollections();
    return () => controller.abort();
  }, [attempt]);

  return (
    <section id="section-collections" className="no-bottom">
      <div className="container">
        <div className="text-center">
          <h2>Hot Collections</h2>
          <div className="small-border bg-color-2"></div>
        </div>
        {failed ? (
          <div role="alert" className="text-center">
            <p>Couldn't load collections.</p>
            <button
              type="button"
              className="btn-main"
              onClick={() => setAttempt(attempt + 1)}
            >
              Try again
            </button>
          </div>
        ) : !collections ? (
          <CollectionSkeletons />
        ) : collections.length ? (
          <CollectionCarousel collections={collections} />
        ) : (
          <p className="text-center">No collections available.</p>
        )}
      </div>
    </section>
  );
};

export default HotCollections;
