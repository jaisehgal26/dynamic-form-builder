type Options = { color?: "success" | "danger"; duration?: number };

// The kit's script works on the page itself, so it is only loaded in the browser.
const show = (message: string, options: Options) => {
  void import("@jaisehgal26/ui-kit/ui-kit.js").then((kit) =>
    kit.toast(message, options),
  );
};

export const toast = {
  success: (message: string) => show(message, { color: "success" }),
  error: (message: string) => show(message, { color: "danger", duration: 8000 }),
};
