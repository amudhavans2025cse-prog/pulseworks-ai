import axios from "axios";
import { Link, useLocation, useNavigate } from "react-router";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

const API_URL = "http://localhost:3000/api/auth/login";

const loginSchema = z.object({
  email: z.string().trim().min(1, "Email is required.").email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

const Login = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (formData) => {
    clearErrors("root");

    try {
      const { data } = await axios.post(API_URL, formData);
      localStorage.setItem("token", data.token);
      const returnTo = location.state?.from?.pathname;
      navigate(typeof returnTo === "string" ? returnTo : "/tasks", {
        replace: true,
      });
    } catch (requestError) {
      setError("root", {
        type: "server",
        message:
          requestError.response?.data?.message ??
          "Unable to log in. Check that the API server is running.",
      });
    }
  };

  return (
    <main className="grid min-h-dvh place-items-center bg-white px-4 py-6 font-sans text-[#242424]">
      <section
        className="w-full max-w-[424px] rounded-[14px] border-2 border-[#929db0] bg-white px-8 pt-9 pb-[18px] max-[420px]:px-[22px]"
        aria-labelledby="login-title"
      >
        <h1 className="mb-8 text-center text-[23px] leading-[1.3] font-bold text-[#203b5e]" id="login-title">
          PulseWorks AI
        </h1>
        <form className="flex flex-col gap-[26px]" onSubmit={handleSubmit(onSubmit)} noValidate>
          <label className="flex flex-col gap-1 text-sm" htmlFor="login-email">
            <span>Email</span>
            <input
              id="login-email"
              type="email"
              placeholder="name@college.edu"
              autoComplete="email"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "login-email-error" : undefined}
              className="h-11 w-full rounded-md border-2 border-[#929db0] bg-white px-3 text-sm text-[#242424] placeholder:text-[#7d8ba1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#203b5e] aria-invalid:border-[#b42318]"
              {...register("email")}
            />
            {errors.email && (
              <span className="text-[13px] leading-[1.4] text-[#b42318]" id="login-email-error" role="alert">
                {errors.email.message}
              </span>
            )}
          </label>
          <label className="flex flex-col gap-1 text-sm" htmlFor="login-password">
            <span>Password</span>
            <input
              id="login-password"
              type="password"
              placeholder="**********"
              autoComplete="current-password"
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? "login-password-error" : undefined}
              className="h-11 w-full rounded-md border-2 border-[#929db0] bg-white px-3 text-sm text-[#242424] placeholder:text-[#7d8ba1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#203b5e] aria-invalid:border-[#b42318]"
              {...register("password")}
            />
            {errors.password && (
              <span className="text-[13px] leading-[1.4] text-[#b42318]" id="login-password-error" role="alert">
                {errors.password.message}
              </span>
            )}
          </label>
          <button
            className="-mt-px min-h-[52px] rounded-lg bg-[#203b5e] text-[15px] font-bold text-white transition-colors duration-150 hover:bg-[#182f4d] active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#203b5e] disabled:cursor-not-allowed disabled:opacity-65 motion-reduce:transition-none"
            type="submit"
            disabled={isSubmitting}
          >
            Log in
          </button>
          {errors.root && <p className="m-0 text-[13px] leading-[1.4] text-[#b42318]" role="alert">{errors.root.message}</p>}
        </form>
        <p className="mt-[31px] mb-0 text-center text-sm leading-6 text-[#315477]">
          New here? <Link className="ml-1 text-[#315477] no-underline hover:underline focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#203b5e]" to="/register">Create a workspace</Link>
        </p>
      </section>
    </main>
  );
};

export default Login;
