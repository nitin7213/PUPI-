const IMAGE = `url altText width height`;
const MONEY = `amount currencyCode`;

export const PRODUCT_QUERY = /* GraphQL */ `
  query Product($handle: String!) {
    product(handle: $handle) {
      id
      handle
      title
      description
      featuredImage { ${IMAGE} }
      variants(first: 50) {
        nodes {
          id
          title
          availableForSale
          price { ${MONEY} }
          compareAtPrice { ${MONEY} }
          selectedOptions { name value }
        }
      }
    }
  }
`;

const CART_FIELDS = /* GraphQL */ `
  fragment CartFields on Cart {
    id
    checkoutUrl
    totalQuantity
    cost { subtotalAmount { ${MONEY} } totalAmount { ${MONEY} } }
    discountCodes { code applicable }
    lines(first: 50) {
      nodes {
        id
        quantity
        cost { totalAmount { ${MONEY} } }
        attributes { key value }
        merchandise {
          ... on ProductVariant {
            id
            title
            image { ${IMAGE} }
            product { title }
          }
        }
      }
    }
  }
`;

export const CART_QUERY = /* GraphQL */ `
  query Cart($id: ID!) { cart(id: $id) { ...CartFields } }
  ${CART_FIELDS}
`;

export const CART_CREATE = /* GraphQL */ `
  mutation CartCreate($lines: [CartLineInput!], $buyer: CartBuyerIdentityInput) {
    cartCreate(input: { lines: $lines, buyerIdentity: $buyer }) {
      cart { ...CartFields }
      userErrors { message }
    }
  }
  ${CART_FIELDS}
`;

export const CART_LINES_ADD = /* GraphQL */ `
  mutation CartLinesAdd($cartId: ID!, $lines: [CartLineInput!]!) {
    cartLinesAdd(cartId: $cartId, lines: $lines) {
      cart { ...CartFields }
      userErrors { message }
    }
  }
  ${CART_FIELDS}
`;

export const CART_LINES_UPDATE = /* GraphQL */ `
  mutation CartLinesUpdate($cartId: ID!, $lines: [CartLineUpdateInput!]!) {
    cartLinesUpdate(cartId: $cartId, lines: $lines) {
      cart { ...CartFields }
      userErrors { message }
    }
  }
  ${CART_FIELDS}
`;

export const CART_LINES_REMOVE = /* GraphQL */ `
  mutation CartLinesRemove($cartId: ID!, $lineIds: [ID!]!) {
    cartLinesRemove(cartId: $cartId, lineIds: $lineIds) {
      cart { ...CartFields }
      userErrors { message }
    }
  }
  ${CART_FIELDS}
`;

export const CART_DISCOUNT_CODES_UPDATE = /* GraphQL */ `
  mutation CartDiscountCodesUpdate($cartId: ID!, $discountCodes: [String!]!) {
    cartDiscountCodesUpdate(cartId: $cartId, discountCodes: $discountCodes) {
      cart { ...CartFields }
      userErrors { message }
    }
  }
  ${CART_FIELDS}
`;
