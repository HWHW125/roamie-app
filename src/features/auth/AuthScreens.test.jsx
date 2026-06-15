import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LoginScreen, RegisterScreen } from "./AuthScreens.jsx";

describe("authentication screens", () => {
  it("validates login input before submitting", () => {
    const onSuccess = vi.fn();

    render(
      <LoginScreen onBack={vi.fn()} onRegister={vi.fn()} onForgotPassword={vi.fn()} onSuccess={onSuccess} />
    );

    fireEvent.click(screen.getByRole("button", { name: "Log In" }));

    expect(screen.getByText("Enter a valid email address.")).toBeInTheDocument();
    expect(screen.getByText("Password must be at least 6 characters.")).toBeInTheDocument();
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it("submits valid registration details", () => {
    const onSuccess = vi.fn();

    render(<RegisterScreen onBack={vi.fn()} onLogin={vi.fn()} onSuccess={onSuccess} />);

    fireEvent.change(screen.getByPlaceholderText("Mina Roams"), { target: { value: "Mina" } });
    fireEvent.change(screen.getByPlaceholderText("you@example.com"), {
      target: { value: "mina@example.com" },
    });
    fireEvent.change(screen.getByPlaceholderText("6+ characters"), {
      target: { value: "secret1" },
    });
    fireEvent.change(screen.getByPlaceholderText("Repeat it"), {
      target: { value: "secret1" },
    });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: "Create My Account" }));

    expect(onSuccess).toHaveBeenCalledWith({
      name: "Mina",
      email: "mina@example.com",
      password: "secret1",
    });
  });
});
