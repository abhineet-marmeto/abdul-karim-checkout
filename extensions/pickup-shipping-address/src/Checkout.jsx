import "@shopify/ui-extensions/preact";
import {
  useBillingAddress,
  useDeliveryGroups,
  useApplyAttributeChange,
  useAttributeValues,
  useBuyerJourneyIntercept,
} from "@shopify/ui-extensions/checkout/preact";
import { render } from "preact";

export default function extension() {
  render(<BillingToShippingOnPickup />, document.body);
}

function serializeAddress(address) {
  if (!address) return null;

  return {
    name: address.name || "",
    company: address.company || "",
    address1: address.address1 || "",
    address2: address.address2 || "",
    city: address.city || "",
    countryCode: address.countryCode || "",
    provinceCode: address.provinceCode || "",
    zip: address.zip || "",
    phone: address.phone || "",
  };
}

function BillingToShippingOnPickup() {
  const applyAttributeChange = useApplyAttributeChange();
  const billingAddress = useBillingAddress();
  const deliveryGroups = useDeliveryGroups();

  const [shippingAddressSnapshot] = useAttributeValues(["shipping_address_snapshot"]);

  if (!deliveryGroups.length) return null;

  const firstGroup = deliveryGroups[0];
  // console.log("first group :Xxxx: ", firstGroup);
  
  const selectedHandle = firstGroup.selectedDeliveryOption?.handle;
  const selectedOption = firstGroup.deliveryOptions.find((option) => option.handle === selectedHandle);

  // check for delivery type whether it is equal to pickup options
  const isPickupSelected =
    selectedOption && (selectedOption.type === "pickup" || selectedOption.type === "pickupPoint" || selectedOption.type === "local");        


  async function saveBillingAddressSnapshotIfNeeded() {
    if (!applyAttributeChange || !billingAddress) return;

    const currentSerialized = serializeAddress(billingAddress);

    let existingSnapshot = null;
    if (shippingAddressSnapshot) {
      try {
        existingSnapshot = JSON.parse(shippingAddressSnapshot);
      } catch (_error) {
        existingSnapshot = null;
      }
    }

    // check for same address value is already stored in attribute 
    const hasSameSnapshot = existingSnapshot && JSON.stringify(existingSnapshot) === JSON.stringify(currentSerialized);

    // Only write if it's different or missing
    if (!hasSameSnapshot) {
      const attrRes = await applyAttributeChange({
        type: "updateAttribute",
        key: "shipping_address_snapshot",
        value: JSON.stringify(currentSerialized),
      });

      // console.log(" result of changing attribute :xx: ", attrRes);
    }
  }

  // Buyer journey intercept: before moving forward check and store billing address in attribute.
  useBuyerJourneyIntercept(() => {
    if (isPickupSelected) {
      // console.log(" is pickup selected :xx: ", isPickupSelected);
      void saveBillingAddressSnapshotIfNeeded();
    }

    return {
      behavior: "allow",
    };
  });

  return null;
}