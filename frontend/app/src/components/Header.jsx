import React from "react";
import { Link, useNavigate } from "react-router-dom";

const Header = () => {
  const navigate = useNavigate();

  const userInfo = JSON.parse(
    localStorage.getItem("userInfo") || "null"
  );

  const logoutHandler = () => {
    localStorage.removeItem("userInfo");
    navigate("/login");
  };

  return (
    <nav
      className="navbar navbar-expand-lg"
      style={{
        backgroundColor: "#2f4353",
      }}
    >
      <div className="container-fluid">

        {/* App Name */}
        <Link
          className="navbar-brand text-white"
          to="/"
        >
          Social Media App
        </Link>

        {/* Mobile Button */}
        <button
          className="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#navbarContent"
          aria-controls="navbarContent"
          aria-expanded="false"
          aria-label="Toggle navigation"
        >
          <span className="navbar-toggler-icon"></span>
        </button>

        <div
          className="collapse navbar-collapse"
          id="navbarContent"
        >

          {/* LEFT MENU */}
          <ul className="navbar-nav me-auto">

            {/* Home */}
            <li className="nav-item">
              <Link
                className="nav-link text-white"
                to="/"
              >
                Home
              </Link>
            </li>

            {/* Chat */}
            {userInfo && (
              <li className="nav-item">
                <Link
                  className="nav-link text-white"
                  to="/chats"
                >
                  Chat
                </Link>
              </li>
            )}

          </ul>

          {/* RIGHT MENU */}
          <ul className="navbar-nav">

            {userInfo ? (

              <li className="nav-item dropdown">

                <a
                  className="nav-link dropdown-toggle text-white"
                  href="#!"
                  data-bs-toggle="dropdown"
                  role="button"
                  aria-expanded="false"
                  onClick={(e) => e.preventDefault()}
                >
                  Welcome {userInfo.username}
                </a>

                <ul className="dropdown-menu dropdown-menu-end">

                  <li>
                    <Link
                      className="dropdown-item"
                      to="/profile"
                    >
                      Profile
                    </Link>
                  </li>

                  <li>
                    <button
                      className="dropdown-item"
                      onClick={logoutHandler}
                    >
                      Logout
                    </button>
                  </li>

                </ul>

              </li>

            ) : (

              <li className="nav-item dropdown">

                <a
                  className="nav-link dropdown-toggle text-white"
                  href="#!"
                  data-bs-toggle="dropdown"
                  role="button"
                  aria-expanded="false"
                  onClick={(e) => e.preventDefault()}
                >
                  Signin
                </a>

                <ul className="dropdown-menu dropdown-menu-end">

                  <li>
                    <Link
                      className="dropdown-item"
                      to="/login"
                    >
                      Login
                    </Link>
                  </li>

                  <li>
                    <Link
                      className="dropdown-item"
                      to="/signup"
                    >
                      Signup
                    </Link>
                  </li>

                </ul>

              </li>

            )}

          </ul>

        </div>
      </div>
    </nav>
  );
};

export default Header;