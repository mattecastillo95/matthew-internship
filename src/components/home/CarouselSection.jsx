import React, { useEffect, useState } from "react";
import axios from "axios";
import { useKeenSlider } from "keen-slider/react";
import { FaAngleLeft, FaAngleRight } from "react-icons/fa";
import "keen-slider/keen-slider.min.css";
import "./CarouselSection.css";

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

function Carousel({ items, title, noun, Card }) {
  const [sliderRef, slider] = useKeenSlider(sliderOptions);

  return (
    <div
      className="position-relative"
      role="group"
      aria-roledescription="carousel"
      aria-label={title}
    >
      <div ref={sliderRef} className="keen-slider">
        {items.map((item) => (
          <div className="keen-slider__slide" key={item.id}>
            <Card item={item} />
          </div>
        ))}
      </div>
      <button
        type="button"
        className="owl-prev"
        aria-label={`Previous ${noun}`}
        onClick={() => slider.current.prev()}
      >
        <FaAngleLeft aria-hidden="true" />
      </button>
      <button
        type="button"
        className="owl-next"
        aria-label={`Next ${noun}`}
        onClick={() => slider.current.next()}
      >
        <FaAngleRight aria-hidden="true" />
      </button>
    </div>
  );
}

function LoadingCards({ noun, Placeholder }) {
  return (
    <div className="row" role="status" aria-label={`Loading ${noun}s`}>
      {["", "d-none d-sm-block", "d-none d-lg-block", "d-none d-lg-block"].map(
        (visibility, index) => (
          <div
            className={`col-sm-6 col-lg-3 ${visibility}`}
            key={index}
            aria-hidden="true"
          >
            <Placeholder />
          </div>
        )
      )}
    </div>
  );
}

export default function CarouselSection({
  id,
  title,
  noun,
  url,
  Card,
  Placeholder,
}) {
  const [items, setItems] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    async function loadItems() {
      setFailed(false);
      try {
        const { data } = await axios.get(url, {
          signal,
          timeout: 15000,
        });
        if (!Array.isArray(data)) {
          throw new Error("Unexpected items response");
        }
        if (!signal.aborted) {
          setItems(data);
        }
      } catch {
        if (!signal.aborted) {
          setFailed(true);
        }
      }
    }

    loadItems();
    return () => controller.abort();
  }, [url, attempt]);

  return (
    <section id={id} className="carousel-section no-bottom">
      <div className="container">
        <div className="text-center">
          <h2>{title}</h2>
          <div className="small-border bg-color-2"></div>
        </div>
        {failed ? (
          <div role="alert" className="text-center">
            <p>Couldn't load {noun}s.</p>
            <button
              type="button"
              className="btn-main"
              onClick={() => setAttempt(attempt + 1)}
            >
              Try again
            </button>
          </div>
        ) : !items ? (
          <LoadingCards noun={noun} Placeholder={Placeholder} />
        ) : items.length ? (
          <Carousel items={items} title={title} noun={noun} Card={Card} />
        ) : (
          <p className="text-center">No {noun}s available.</p>
        )}
      </div>
    </section>
  );
}
