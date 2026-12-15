import { useEffect, useState } from "react";
import "./App.css";

function App() {
  const [news, setNews] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [category, setCategory] = useState("technology");
  const [search, setSearch] = useState("");
  const [interests, setInterests] = useState(["technology"]);
  const [loading, setLoading] = useState(true);
  const [recommendationLoading, setRecommendationLoading] = useState(false);
  const [error, setError] = useState("");

  const categories = [
    "technology",
    "business",
    "sports",
    "entertainment",
    "science",
    "health"
  ];

  useEffect(() => {
    fetchNews();
  }, [category]);

  useEffect(() => {
    fetchRecommendations();
  }, [interests]);

  const fetchNews = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `http://localhost:5000/api/news?category=${category}`
      );

      const data = await response.json();

      if (data.status !== "ok") {
        throw new Error("Unable to fetch news");
      }

      setNews(data.articles || []);
    } catch (error) {
      console.error(error);
      setError("Unable to load news. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const fetchRecommendations = async () => {
    try {
      setRecommendationLoading(true);

      const response = await fetch(
        `http://localhost:5000/api/recommendations?interests=${interests.join(",")}`
      );

      const data = await response.json();

      if (data.status === "ok") {
        setRecommendations(data.recommendations || []);
      }
    } catch (error) {
      console.error("Recommendation error:", error);
    } finally {
      setRecommendationLoading(false);
    }
  };

  const toggleInterest = (item) => {
    setInterests((current) => {
      if (current.includes(item)) {
        if (current.length === 1) {
          return current;
        }

        return current.filter((interest) => interest !== item);
      }

      return [...current, item];
    });
  };

  const filteredNews = news.filter((article) => {
    const text = `${article.title || ""} ${
      article.description || ""
    }`.toLowerCase();

    return text.includes(search.toLowerCase());
  });

  return (
    <div className="app">
      <nav className="navbar">
        <div className="logo">
          <span>AI</span> News
        </div>

        <div className="nav-links">
          <a href="#home">Home</a>
          <a href="#trending">Latest News</a>
          <a href="#recommendation">Recommendations</a>
        </div>

        <button className="login-btn">Login</button>
      </nav>

      <main>
        <section className="hero" id="home">
          <div className="hero-content">
            <p className="hero-tag">AI POWERED NEWS</p>

            <h1>
              News that matches
              <br />
              <span>your interests.</span>
            </h1>

            <p className="hero-text">
              Discover relevant news using semantic relationships between
              topics, entities and your interests.
            </p>

            <button
              className="explore-btn"
              onClick={() =>
                document
                  .getElementById("trending")
                  .scrollIntoView({ behavior: "smooth" })
              }
            >
              Explore News
            </button>
          </div>
        </section>

        <section className="interest-section">
          <div className="section-header">
            <div>
              <p className="small-title">PERSONALIZE</p>
              <h2>Your Interests</h2>
            </div>
          </div>

          <p className="interest-text">
            Select the topics you are interested in. The recommendation engine
            uses these interests to find semantically related news.
          </p>

          <div className="interest-buttons">
            {categories.map((item) => (
              <button
                key={item}
                className={
                  interests.includes(item)
                    ? "interest-active"
                    : ""
                }
                onClick={() => toggleInterest(item)}
              >
                {item.charAt(0).toUpperCase() + item.slice(1)}
              </button>
            ))}
          </div>
        </section>

        <section className="news-section" id="trending">
          <div className="section-header">
            <div>
              <p className="small-title">DISCOVER</p>
              <h2>Latest News</h2>
            </div>

            <input
              type="text"
              placeholder="Search news..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="categories">
            {categories.map((item) => (
              <button
                key={item}
                className={
                  category === item ? "active-category" : ""
                }
                onClick={() => setCategory(item)}
              >
                {item.charAt(0).toUpperCase() + item.slice(1)}
              </button>
            ))}
          </div>

          {loading && (
            <div className="no-results">
              <h3>Loading latest news...</h3>
            </div>
          )}

          {error && (
            <div className="no-results">
              <h3>{error}</h3>

              <button className="login-btn" onClick={fetchNews}>
                Try Again
              </button>
            </div>
          )}

          {!loading && !error && (
            <div className="news-grid">
              {filteredNews.map((article, index) => (
                <article className="news-card" key={index}>
                  <img
                    src={
                      article.urlToImage ||
                      "https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=800"
                    }
                    alt={article.title}
                  />

                  <div className="news-content">
                    <span className="category">
                      {category.toUpperCase()}
                    </span>

                    <h3>{article.title}</h3>

                    <p>
                      {article.description ||
                        "Read the latest news and updates from this story."}
                    </p>

                    {article.semantic?.topics?.length > 0 && (
                      <div className="semantic-tags">
                        {article.semantic.topics
                          .slice(0, 3)
                          .map((topic) => (
                            <span key={topic}>{topic}</span>
                          ))}
                      </div>
                    )}

                    <button
                      className="read-btn"
                      onClick={() =>
                        window.open(article.url, "_blank")
                      }
                    >
                      Read Article →
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}

          {!loading &&
            !error &&
            filteredNews.length === 0 && (
              <div className="no-results">
                <h3>No news found</h3>
                <p>Try another search.</p>
              </div>
            )}
        </section>

        <section className="recommendation" id="recommendation">
          <p className="small-title">SEMANTIC AI</p>

          <h2>Recommended For You</h2>

          <p>
            Recommendations are generated by comparing your interests with
            article categories, topics, entities and related concepts.
          </p>

          {recommendationLoading ? (
            <div className="recommendation-loading">
              Generating personalized recommendations...
            </div>
          ) : (
            <div className="recommendation-box">
              {recommendations.map((article, index) => (
                <div
                  className="recommendation-card"
                  key={`${article.url}-${index}`}
                >
                  <span>
                    RECOMMENDATION SCORE:{" "}
                    {article.recommendationScore}
                  </span>

                  <h3>{article.title}</h3>

                  <p>
                    {article.description ||
                      "Recommended based on your selected interests."}
                  </p>

                  <div className="semantic-info">
                    <strong>Why recommended?</strong>

                    <ul>
                      {article.recommendationReason?.map(
                        (reason) => (
                          <li key={reason}>{reason}</li>
                        )
                      )}
                    </ul>
                  </div>

                  {article.semantic?.entities?.length > 0 && (
                    <div className="semantic-tags">
                      {article.semantic.entities
                        .slice(0, 3)
                        .map((entity) => (
                          <span key={entity}>{entity}</span>
                        ))}
                    </div>
                  )}

                  <button
                    className="read-btn recommendation-read"
                    onClick={() =>
                      window.open(article.url, "_blank")
                    }
                  >
                    Read Article →
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      <footer id="about">
        <div className="logo">
          <span>AI</span> News
        </div>

        <p>
          AI-powered personalized news recommendation using
          semantic relationships.
        </p>

        <p>© 2026 AI News. All rights reserved.</p>
      </footer>
    </div>
  );
}

export default App;