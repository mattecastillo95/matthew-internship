import React from "react";
import { NftCard, NftSkeleton } from "../UI/NftCard";
import CarouselSection from "./CarouselSection";

const newItemsUrl =
  "https://us-central1-nft-cloud-functions.cloudfunctions.net/newItems";

export default function NewItems() {
  return (
    <CarouselSection
      id="section-items"
      title="New Items"
      noun="item"
      url={newItemsUrl}
      Card={NftCard}
      Placeholder={NftSkeleton}
    />
  );
}
