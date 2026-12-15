
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const { DataFactory, Store } = require("n3");

const { namedNode, literal, quad } = DataFactory;

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

// RDF STORE


const rdfStore = new Store();

const NEWS = "http://example.org/news/";
const SCHEMA = "http://schema.org/";

// SEMANTIC KNOWLEDGE

const semanticKnowledge = {
  technology: {
    topics: ["technology", "innovation", "digital"],
    entities: [
      "apple",
      "google",
      "microsoft",
      "openai",
      "nvidia",
      "meta",
      "ai"
    ],
    related: [
      "ai",
      "artificial intelligence",
      "software",
      "cloud",
      "cybersecurity"
    ]
  },

  science: {
    topics: ["science", "research", "discovery"],
    entities: [
      "space",
      "nasa",
      "climate",
      "health",
      "research"
    ],
    related: [
      "technology",
      "environment",
      "artificial intelligence"
    ]
  },

  business: {
    topics: ["business", "economy", "finance", "market"],
    entities: [
      "company",
      "stock",
      "bank",
      "market",
      "investment"
    ],
    related: [
      "technology",
      "finance",
      "economy"
    ]
  },

  sports: {
    topics: ["sports", "competition", "game"],
    entities: [
      "cricket",
      "football",
      "basketball",
      "tennis",
      "fifa",
      "nba"
    ],
    related: [
      "competition",
      "players",
      "tournament"
    ]
  },

  entertainment: {
    topics: [
      "entertainment",
      "movies",
      "music",
      "celebrity"
    ],
    entities: [
      "movie",
      "film",
      "actor",
      "music",
      "netflix",
      "hollywood"
    ],
    related: [
      "culture",
      "media",
      "celebrity"
    ]
  },

  health: {
    topics: [
      "health",
      "medicine",
      "wellness"
    ],
    entities: [
      "doctor",
      "hospital",
      "disease",
      "medicine",
      "vaccine"
    ],
    related: [
      "science",
      "research",
      "technology"
    ]
  }
};

// SEMANTIC ANALYSIS

function analyzeArticle(article, category) {

  const text =
    `${article.title || ""} ${article.description || ""}`
      .toLowerCase();

  const knowledge =
    semanticKnowledge[category] || {
      topics: [],
      entities: [],
      related: []
    };

  const topics = knowledge.topics.filter((topic) =>
    text.includes(topic)
  );

  const entities = knowledge.entities.filter((entity) =>
    text.includes(entity)
  );

  const relatedTopics = knowledge.related.filter((topic) =>
    text.includes(topic)
  );

  return {
    ...article,

    semantic: {
      category: category,
      topics: topics,
      entities: entities,
      relatedTopics: relatedTopics
    }
  };
}

// CREATE RDF DATA

function createRDF(article) {

  if (!article.title) {
    return;
  }

  const articleId =
    article.url ||
    article.title;

  const articleNode = namedNode(
    NEWS + encodeURIComponent(articleId)
  );


  // Article title

  rdfStore.add(
    quad(
      articleNode,
      namedNode(SCHEMA + "headline"),
      literal(article.title)
    )
  );


  // Article description

  if (article.description) {

    rdfStore.add(
      quad(
        articleNode,
        namedNode(SCHEMA + "description"),
        literal(article.description)
      )
    );

  }


  // Article URL

  if (article.url) {

    rdfStore.add(
      quad(
        articleNode,
        namedNode(SCHEMA + "url"),
        literal(article.url)
      )
    );

  }


  // Category

  rdfStore.add(
    quad(
      articleNode,
      namedNode(NEWS + "category"),
      literal(article.semantic.category)
    )
  );


  // Topics

  article.semantic.topics.forEach((topic) => {

    rdfStore.add(
      quad(
        articleNode,
        namedNode(NEWS + "hasTopic"),
        literal(topic)
      )
    );

  });


  // Entities

  article.semantic.entities.forEach((entity) => {

    rdfStore.add(
      quad(
        articleNode,
        namedNode(NEWS + "hasEntity"),
        literal(entity)
      )
    );

  });


  // Related topics

  article.semantic.relatedTopics.forEach((topic) => {

    rdfStore.add(
      quad(
        articleNode,
        namedNode(NEWS + "relatedTo"),
        literal(topic)
      )
    );

  });
}


// ==========================================
// RECOMMENDATION CALCULATION
// ==========================================

function calculateRecommendation(article, interests) {

  const text =
    `${article.title || ""} ${article.description || ""}`
      .toLowerCase();

  let score = 0;

  const reasons = [];


  interests.forEach((interest) => {

    const selected = interest.toLowerCase();


    // Category match

    if (article.semantic.category === selected) {

      score += 5;

      reasons.push(
        `Matches your ${selected} interest`
      );

    }


    // Topic match

    if (
      article.semantic.topics.some((topic) =>
        topic.includes(selected) ||
        selected.includes(topic)
      )
    ) {

      score += 4;

      reasons.push(
        `Related to ${selected}`
      );

    }


    // Entity match

    if (
      article.semantic.entities.some((entity) =>
        entity.includes(selected) ||
        selected.includes(entity)
      )
    ) {

      score += 3;

      reasons.push(
        `Contains ${selected}-related information`
      );

    }


    // Related topic match

    if (
      article.semantic.relatedTopics.some((topic) =>
        topic.includes(selected) ||
        selected.includes(topic)
      )
    ) {

      score += 2;

      reasons.push(
        `Semantically connected to ${selected}`
      );

    }


    // Direct text match

    if (text.includes(selected)) {

      score += 2;

    }

  });


  if (score === 0) {

    reasons.push(
      "Based on related news topics"
    );

  }


  return {
    ...article,

    recommendationScore: score,

    recommendationReason:
      [...new Set(reasons)].slice(0, 2)
  };
}



// FETCH NEWS FROM NEWS API


async function fetchNewsByCategory(category) {

  const response = await fetch(
    `https://newsapi.org/v2/top-headlines?country=us&category=${category}&apiKey=${process.env.NEWS_API_KEY}`
  );


  const data = await response.json();


  if (data.status !== "ok") {

    throw new Error(
      data.message || "News API error"
    );

  }


  const articles = data.articles || [];


  return articles.map((article) => {

    // Analyze article

    const analyzedArticle =
      analyzeArticle(
        article,
        category
      );


    // Create RDF triples

    createRDF(
      analyzedArticle
    );


    return analyzedArticle;

  });
}



// HOME ROUTE


app.get("/", (req, res) => {

  res.json({
    message:
      "AI News Recommendation API is running"
  });

});



// NEWS ROUTE


app.get("/api/news", async (req, res) => {

  try {

    const category =
      req.query.category ||
      "technology";


    const articles =
      await fetchNewsByCategory(
        category
      );


    res.json({

      status: "ok",

      totalResults:
        articles.length,

      articles: articles

    });

  } catch (error) {

    console.error(
      "News Error:",
      error.message
    );


    res.status(500).json({

      status: "error",

      message:
        "Failed to fetch news"

    });

  }

});


// RECOMMENDATION ROUTE


app.get(
  "/api/recommendations",
  async (req, res) => {

    try {

      const interestsParam =
        req.query.interests ||
        "technology";


      const interests =
        interestsParam
          .split(",")
          .map((item) =>
            item.trim().toLowerCase()
          )
          .filter(Boolean);


      const categories =
        Object.keys(
          semanticKnowledge
        );


      const results =
        await Promise.all(

          categories.map(
            (category) =>
              fetchNewsByCategory(
                category
              )
          )

        );


      const allArticles =
        results.flat();


      const recommendations =
        allArticles

          .map((article) =>
            calculateRecommendation(
              article,
              interests
            )
          )

          .filter(
            (article) =>
              article.recommendationScore > 0
          )

          .sort(
            (a, b) =>
              b.recommendationScore -
              a.recommendationScore
          )

          .slice(0, 9);


      res.json({

        status: "ok",

        interests: interests,

        recommendations:
          recommendations

      });

    } catch (error) {

      console.error(
        "Recommendation Error:",
        error.message
      );


      res.status(500).json({

        status: "error",

        message:
          "Failed to generate recommendations"

      });

    }

  }
);



// RDF ROUTE


app.get("/api/rdf", (req, res) => {

  try {

    const triples =
      rdfStore.getQuads(
        null,
        null,
        null,
        null
      );


    const rdfData =
      triples.map((triple) => ({

        subject:
          triple.subject.value,

        predicate:
          triple.predicate.value,

        object:
          triple.object.value

      }));


    res.json({

      status: "ok",

      totalTriples:
        rdfData.length,

      triples:
        rdfData

    });

  } catch (error) {

    console.error(
      "RDF Error:",
      error.message
    );


    res.status(500).json({

      status: "error",

      message:
        "Failed to retrieve RDF data"

    });

  }

});

// START SERVER


app.listen(PORT, () => {

  console.log(
    `Backend running on http://localhost:${PORT}`
  );

});
