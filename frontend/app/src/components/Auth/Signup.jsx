
import React, { useState } from "react";
import { Form, Button, Container, Row, Col } from "react-bootstrap";
import { Link, useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import API_BASE_URL from "../../config/api";

function Signup() {
  const navigate = useNavigate();
  const location = useLocation();

  const redirect =
    new URLSearchParams(location.search).get("redirect") || "/";

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [showPassword, setShowPassword] = useState(false);

  const [formValues, setFormValues] = useState({
    username: "",
    email: "",
    password: "",
    confirmpassword: "",
    termsAccepted: false,
  });

  const [formErrors, setFormErrors] = useState({
    username: "",
    email: "",
    password: "",
    confirmpassword: "",
    termsAccepted: "",
  });

  // Validate individual field
  const validateField = (name, value, values = formValues) => {
    let fieldError = "";

    if (name === "username") {
      if (!value.trim()) {
        fieldError = "Username is required";
      } else if (value.trim().length < 3) {
        fieldError = "Username must be at least 3 characters";
      }
    }

    if (name === "email") {
      if (!value.trim()) {
        fieldError = "Email is required";
      } else if (!/\S+@\S+\.\S+/.test(value)) {
        fieldError = "Email is invalid";
      }
    }

    if (name === "password") {
      if (!value) {
        fieldError = "Password is required";
      } else if (value.length < 6) {
        fieldError = "Password must be at least 6 characters";
      }
    }

    if (name === "confirmpassword") {
      if (!value) {
        fieldError = "Confirm password is required";
      } else if (value !== values.password) {
        fieldError = "Passwords do not match";
      }
    }

    if (name === "termsAccepted") {
      if (!value) {
        fieldError = "Please accept the terms and conditions";
      }
    }

    return fieldError;
  };

  // Handle input changes
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    const newValue = type === "checkbox" ? checked : value;

    const updatedValues = {
      ...formValues,
      [name]: newValue,
    };

    setFormValues(updatedValues);

    const fieldError = validateField(name, newValue, updatedValues);

    setFormErrors((prev) => ({
      ...prev,
      [name]: fieldError,
    }));

    // Re-check confirm password when password changes
    if (name === "password") {
      const confirmError = validateField(
        "confirmpassword",
        updatedValues.confirmpassword,
        updatedValues
      );

      setFormErrors((prev) => ({
        ...prev,
        password: fieldError,
        confirmpassword: confirmError,
      }));
    }

    setMessage("");
    setError("");
  };

  // Get Bootstrap validation class
  const getValidationClass = (name) => {
    const value = formValues[name];

    if (value === "" || value === false) {
      return "";
    }

    return formErrors[name] ? "is-invalid" : "is-valid";
  };

  // Validate complete form
  const isFormValid = () => {
    const errors = {};

    Object.keys(formValues).forEach((name) => {
      errors[name] = validateField(
        name,
        formValues[name],
        formValues
      );
    });

    setFormErrors((prev) => ({
      ...prev,
      ...errors,
    }));

    return (
      formValues.username.trim() !== "" &&
      formValues.email.trim() !== "" &&
      formValues.password !== "" &&
      formValues.confirmpassword !== "" &&
      formValues.password === formValues.confirmpassword &&
      formValues.termsAccepted === true &&
      Object.values(errors).every((err) => err === "")
    );
  };

  // Submit signup form
  const submitHandler = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");

    if (!isFormValid()) {
      setMessage("Please fill out the form correctly.");
      return;
    }

    try {
      setLoading(true);

      const signupData = {
        username: formValues.username.trim(),
        email: formValues.email.trim(),
        password: formValues.password,
      };

      const response = await axios.post(
        `${API_BASE_URL}/api/auth/signup`,
        signupData,
        {
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      console.log("Signup response:", response.data);

      // Save user information if backend returns it
      if (response.data) {
        localStorage.setItem(
          "userInfo",
          JSON.stringify(response.data)
        );
      }

      setMessage("Signup successful!");

      // Clear form
      setFormValues({
        username: "",
        email: "",
        password: "",
        confirmpassword: "",
        termsAccepted: false,
      });

      setFormErrors({
        username: "",
        email: "",
        password: "",
        confirmpassword: "",
        termsAccepted: "",
      });

      // Redirect after successful signup
      setTimeout(() => {
        navigate(redirect);
      }, 1000);
    } catch (err) {
      console.error("Signup Error:", err);

      setError(
        err.response?.data?.message ||
          err.response?.data?.error ||
          "Signup failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container>
      <Row className="justify-content-md-center mt-4">
        <Col xs={12} md={6}>
          <h3 className="text-center my-4">
            Signup Here
          </h3>

          {message && (
            <div className="alert alert-danger">
              {message}
            </div>
          )}

          {error && (
            <div className="alert alert-danger">
              {error}
            </div>
          )}

          {loading && (
            <p className="text-center">
              Signing up...
            </p>
          )}

          <Form onSubmit={submitHandler} noValidate>
            {/* Username */}
            <Form.Group className="mb-3">
              <Form.Label>Username</Form.Label>

              <Form.Control
                id="username"
                type="text"
                name="username"
                value={formValues.username}
                onChange={handleChange}
                className={getValidationClass("username")}
              />

              {formErrors.username && (
                <div className="text-danger mt-1">
                  {formErrors.username}
                </div>
              )}
            </Form.Group>

            {/* Email */}
            <Form.Group className="mb-3">
              <Form.Label>Email</Form.Label>

              <Form.Control
                id="email"
                type="email"
                name="email"
                value={formValues.email}
                onChange={handleChange}
                className={getValidationClass("email")}
              />

              {formErrors.email && (
                <div className="text-danger mt-1">
                  {formErrors.email}
                </div>
              )}
            </Form.Group>

            {/* Password */}
            <Form.Group className="mb-3">
              <Form.Label>
                Password{" "}
                <i
                  className={
                    showPassword
                      ? "fa fa-eye"
                      : "fa fa-eye-slash"
                  }
                  onClick={() =>
                    setShowPassword(!showPassword)
                  }
                  style={{
                    cursor: "pointer",
                    marginLeft: "5px",
                  }}
                ></i>
              </Form.Label>

              <Form.Control
                id="password"
                type={showPassword ? "text" : "password"}
                name="password"
                value={formValues.password}
                onChange={handleChange}
                className={getValidationClass("password")}
              />

              {formErrors.password && (
                <div className="text-danger mt-1">
                  {formErrors.password}
                </div>
              )}
            </Form.Group>

            {/* Confirm Password */}
            <Form.Group className="mb-3">
              <Form.Label>
                Confirm Password
              </Form.Label>

              <Form.Control
                id="confirmpassword"
                type={showPassword ? "text" : "password"}
                name="confirmpassword"
                value={formValues.confirmpassword}
                onChange={handleChange}
                className={getValidationClass(
                  "confirmpassword"
                )}
              />

              {formErrors.confirmpassword && (
                <div className="text-danger mt-1">
                  {formErrors.confirmpassword}
                </div>
              )}
            </Form.Group>

            {/* Terms */}
            <Form.Group className="mb-3">
              <Form.Check
                type="checkbox"
                id="termsAccepted"
                name="termsAccepted"
                label="Agree to terms and conditions"
                checked={formValues.termsAccepted}
                onChange={handleChange}
              />

              {formErrors.termsAccepted && (
                <div className="text-danger mt-1">
                  {formErrors.termsAccepted}
                </div>
              )}
            </Form.Group>

            {/* Signup Button */}
            <Button
              type="submit"
              variant="success"
              disabled={loading}
            >
              {loading ? "Signing up..." : "Signup"}
            </Button>
          </Form>

          <Row className="py-3">
            <Col>
              Already User?{" "}
              <Link to="/login">
                Login
              </Link>
            </Col>
          </Row>
        </Col>
      </Row>
    </Container>
  );
}

export default Signup;
