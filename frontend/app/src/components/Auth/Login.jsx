import React, { useState } from "react";
import {
  Form,
  Button,
  Container,
  Row,
  Col,
  InputGroup,
  Card,
} from "react-bootstrap";
import { Link, useNavigate, useLocation } from "react-router-dom";
import axios from "axios";

function Login() {
  const navigate = useNavigate();
  const location = useLocation();

  const redirect =
    new URLSearchParams(location.search).get("redirect") || "/";

  const [message, setMessage] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Form values
  const [formValues, setFormValues] = useState({
    email: "",
    password: "",
    token: "",
  });

  // Form errors
  const [formErrors, setFormErrors] = useState({
    email: "",
    password: "",
    token: "",
  });

  // Validation class
  const getValidationClass = (name) => {
    const value = formValues[name];

    if (!value) {
      return "";
    }

    return formErrors[name] ? "is-invalid" : "is-valid";
  };

  // Handle input changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    let newValue = value;

    // OTP should contain only numbers
    if (name === "token") {
      newValue = value.replace(/\D/g, "").slice(0, 6);
    }

    const updatedValues = {
      ...formValues,
      [name]: newValue,
    };

    setFormValues(updatedValues);

    // Clear general messages
    setError("");
    setMessage("");

    // Validation
    let fieldError = "";

    if (name === "email") {
      if (!newValue.trim()) {
        fieldError = "Email is required";
      } else if (!/\S+@\S+\.\S+/.test(newValue)) {
        fieldError = "Enter a valid email";
      }
    }

    if (name === "password") {
      if (!newValue) {
        fieldError = "Password is required";
      }
    }

    if (name === "token") {
      if (newValue && newValue.length !== 6) {
        fieldError = "OTP must be 6 digits";
      }
    }

    setFormErrors((prev) => ({
      ...prev,
      [name]: fieldError,
    }));
  };

  // Show / hide password
  const toggleShow = () => {
    setShow(!show);
  };

  // Submit login
  const submitHandler = async (e) => {
    e.preventDefault();

    let errors = {
      email: "",
      password: "",
      token: "",
    };

    // Email validation
    if (!formValues.email.trim()) {
      errors.email = "Email is required";
    } else if (!/\S+@\S+\.\S+/.test(formValues.email)) {
      errors.email = "Enter a valid email";
    }

    // Password validation
    if (!formValues.password) {
      errors.password = "Password is required";
    }

    // OTP validation
    // OTP is optional here because only 2FA-enabled users need it.
    if (
      formValues.token &&
      formValues.token.length !== 6
    ) {
      errors.token = "OTP must be 6 digits";
    }

    setFormErrors(errors);

    // Stop if there are validation errors
    if (Object.values(errors).some((err) => err !== "")) {
      setError("Please fill out the form correctly.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setMessage("");

      const config = {
        headers: {
          "Content-Type": "application/json",
        },
      };

      // Login API
      const { data } = await axios.post(
        "http://localhost:5000/api/auth/login",
        {
          email: formValues.email,
          password: formValues.password,
          token: formValues.token,
        },
        config
      );

      console.log("Login response:", data);

      // Save logged-in user details
      localStorage.setItem(
        "userInfo",
        JSON.stringify(data)
      );

      setMessage("Login successful!");

      // Go to requested page
      navigate(redirect);
    } catch (err) {
      console.error("Login Error:", err);

      setError(
        err.response?.data?.message ||
          "Login failed. Please check your email and password."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container>
      <Row className="justify-content-md-center mt-5">
        <Col xs={12} md={6}>
          <Card className="shadow-sm">
            <Card.Body>
              <h3 className="text-center mb-4">
                Login Here
              </h3>

              {/* Error Message */}
              {error && (
                <div className="alert alert-danger">
                  {error}
                </div>
              )}

              {/* Success Message */}
              {message && (
                <div className="alert alert-success">
                  {message}
                </div>
              )}

              {/* Loading */}
              {loading && (
                <p className="text-center">
                  Logging in...
                </p>
              )}

              <Form onSubmit={submitHandler}>
                {/* Email */}
                <Form.Group
                  className="mb-3"
                  controlId="email"
                >
                  <Form.Label>Email</Form.Label>

                  <Form.Control
                    required
                    type="email"
                    name="email"
                    value={formValues.email}
                    placeholder="Enter email"
                    isInvalid={!!formErrors.email}
                    className={getValidationClass(
                      "email"
                    )}
                    onChange={handleChange}
                  />

                  <Form.Control.Feedback type="invalid">
                    {formErrors.email}
                  </Form.Control.Feedback>
                </Form.Group>

                {/* Password */}
                <Form.Group
                  className="mb-3"
                  controlId="password"
                >
                  <Form.Label>Password</Form.Label>

                  <InputGroup>
                    <Form.Control
                      required
                      type={show ? "text" : "password"}
                      name="password"
                      value={formValues.password}
                      placeholder="Enter password"
                      isInvalid={!!formErrors.password}
                      className={getValidationClass(
                        "password"
                      )}
                      onChange={handleChange}
                    />

                    <InputGroup.Text
                      onClick={toggleShow}
                      style={{ cursor: "pointer" }}
                    >
                      <i
                        className={
                          show
                            ? "fa fa-eye"
                            : "fa fa-eye-slash"
                        }
                      ></i>
                    </InputGroup.Text>
                  </InputGroup>

                  {formErrors.password && (
                    <div className="text-danger mt-1">
                      {formErrors.password}
                    </div>
                  )}
                </Form.Group>

                {/* OTP */}
                <Form.Group className="mb-3">
                  <Form.Label>OTP</Form.Label>

                  <Form.Control
                    type="text"
                    name="token"
                    value={formValues.token}
                    placeholder="Enter your OTP"
                    isInvalid={!!formErrors.token}
                    className={getValidationClass(
                      "token"
                    )}
                    onChange={handleChange}
                    maxLength={6}
                    inputMode="numeric"
                  />

                  <Form.Control.Feedback type="invalid">
                    {formErrors.token}
                  </Form.Control.Feedback>

                  <Form.Text className="text-muted">
                    If 2FA is enabled, enter the 6-digit
                    OTP from Google Authenticator.
                  </Form.Text>
                </Form.Group>

                {/* Login Button */}
                <Button
                  type="submit"
                  variant="primary"
                  className="w-100"
                  disabled={loading}
                >
                  {loading
                    ? "Logging in..."
                    : "Login"}
                </Button>
              </Form>

              {/* Signup Link */}
              <Row className="py-3">
                <Col>
                  New User?{" "}
                  <Link
                    to={`/signup?redirect=${redirect}`}
                  >
                    Sign Up
                  </Link>
                </Col>
              </Row>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
}

export default Login;