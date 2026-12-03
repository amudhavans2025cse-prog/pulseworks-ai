import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const userSchema = z.object({
  username: z
    .string()
    .trim()
    .min(1, "Enter a username.")
    .refine(
      (username) => !/^\d+$/.test(username),
      "Username cannot contain only numbers."
    ),
  email: z.string().trim().email("Enter a valid email address."),
  phonenumber: z
    .string()
    .trim()
    .regex(/^[0-9]{10}$/, "Enter a phone number with exactly 10 digits."),
});

const UserForm = ({ user, onSubmit, onCancel }) => {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(userSchema),
    defaultValues: {
      username: user?.username ?? "",
      email: user?.email ?? "",
      phonenumber: user?.phonenumber ?? "",
    },
  });

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="mx-auto mb-8 w-full max-w-[880px] rounded-2xl border-2 border-[#929db0] bg-white px-12 pt-10 pb-8 max-sm:px-5 max-sm:pt-7 max-sm:pb-[22px]"
      noValidate
    >
      <h2 className="mb-[30px] text-2xl font-bold text-[#203b5e]">{user ? "Edit User" : "New User"}</h2>

      <div className="grid grid-cols-2 gap-5 max-sm:grid-cols-1">
        <label className="flex min-w-0 flex-col gap-1.5 text-sm text-[#303030]">
          <span>Username</span>
          <input
            {...register("username")}
            aria-invalid={Boolean(errors.username)}
            aria-describedby={errors.username ? "user-username-error" : undefined}
            placeholder="Enter username"
            className="min-h-12 w-full rounded-md border-2 border-[#929db0] bg-white px-[13px] py-[11px] text-[#242424] placeholder:text-[#8290a5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#203b5e] aria-invalid:border-[#b42318]"
          />
          {errors.username && (
            <span className="text-[13px] text-[#b42318]" id="user-username-error" role="alert">
              {errors.username.message}
            </span>
          )}
        </label>

        <label className="flex min-w-0 flex-col gap-1.5 text-sm text-[#303030]">
          <span>Email</span>
          <input
            type="email"
            {...register("email")}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "user-email-error" : undefined}
            placeholder="name@college.edu"
            className="min-h-12 w-full rounded-md border-2 border-[#929db0] bg-white px-[13px] py-[11px] text-[#242424] placeholder:text-[#8290a5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#203b5e] aria-invalid:border-[#b42318]"
          />
          {errors.email && (
            <span className="text-[13px] text-[#b42318]" id="user-email-error" role="alert">
              {errors.email.message}
            </span>
          )}
        </label>

        <label className="col-span-full flex min-w-0 flex-col gap-1.5 text-sm text-[#303030]">
          <span>Phone number</span>
          <input
            type="tel"
            maxLength={10}
            {...register("phonenumber")}
            aria-invalid={Boolean(errors.phonenumber)}
            aria-describedby={errors.phonenumber ? "user-phone-error" : undefined}
            placeholder="10-digit phone number"
            className="min-h-12 w-full rounded-md border-2 border-[#929db0] bg-white px-[13px] py-[11px] text-[#242424] placeholder:text-[#8290a5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#203b5e] aria-invalid:border-[#b42318]"
          />
          {errors.phonenumber && (
            <span className="text-[13px] text-[#b42318]" id="user-phone-error" role="alert">
              {errors.phonenumber.message}
            </span>
          )}
        </label>
      </div>

      <div className="mt-8 flex items-center justify-between gap-4 max-sm:flex-col-reverse max-sm:items-stretch">
        <button
          type="button"
          onClick={onCancel}
          className="min-h-[54px] min-w-[196px] cursor-pointer rounded-[9px] bg-transparent text-[15px] font-bold text-[#303030] hover:bg-[#f1f4f8] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#203b5e] max-sm:w-full"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="min-h-[54px] min-w-[196px] cursor-pointer rounded-[9px] bg-[#203b5e] text-[15px] font-bold text-white transition duration-150 hover:bg-[#182f4d] active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#203b5e] disabled:cursor-not-allowed disabled:opacity-65 motion-reduce:transition-none max-sm:w-full"
        >
          {isSubmitting ? "Saving..." : user ? "Save changes" : "Save user"}
        </button>
      </div>
    </form>
  );
};

export default UserForm;