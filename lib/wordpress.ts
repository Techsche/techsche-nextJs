
import { GraphQLClient, gql } from "graphql-request";

const endpoint = process.env.WORDPRESS_GRAPHQL_URL;

if (!endpoint) {
  throw new Error("WORDPRESS_GRAPHQL_URL is missing in .env.local");
}

export const wordpress = new GraphQLClient(endpoint);

export const GET_SITE_DATA = gql`
  query GetSiteData {
    generalSettings {
      title
      description
      url
    }

    pages(first: 100) {
      nodes {
        databaseId
        title
        uri
        slug
        content
      }
    }

    posts(first: 10) {
      nodes {
        databaseId
        title
        uri
        date
        excerpt
      }
    }
  }
`;

export async function getSiteData() {
  return wordpress.request(GET_SITE_DATA);
}
