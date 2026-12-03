import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const taskSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Title must be 3-120 characters.")
    .max(120, "Title must be 3-120 characters."),
  description: z.string(),
  status: z.enum(["To do", "In progress", "Done"]),
  owner: z.string().trim().min(1, "Enter a task owner."),
});

const TaskForm = ({ task, onSubmit, onCancel }) => {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      title: task?.title ?? "",
      description: task?.description ?? "",
      status: task?.status ?? "To do",
      owner: task?.owner ?? "",
    },
  });

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="mx-auto mb-8 w-full max-w-[880px] rounded-2xl border-2 border-[#929db0] bg-white px-12 pt-10 pb-8 max-sm:px-5 max-sm:pt-7 max-sm:pb-[22px]"
      noValidate
    >
      <h2 className="mb-[30px] text-2xl font-bold text-[#203b5e]">{task ? "Edit Task" : "New Task"}</h2>

      <div className="grid grid-cols-2 gap-5 max-sm:grid-cols-1">
        <label className="col-span-full flex min-w-0 flex-col gap-1.5 text-sm text-[#303030]">
          <span>Title</span>
          <input
            {...register("title")}
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? "task-title-error" : undefined}
            placeholder="Enter task title"
            className="min-h-12 w-full rounded-md border-2 border-[#929db0] bg-white px-[13px] py-[11px] text-[#242424] placeholder:text-[#8290a5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#203b5e] aria-invalid:border-[#b42318]"
          />
          {errors.title && (
            <span className="text-[13px] text-[#b42318]" id="task-title-error" role="alert">
              {errors.title.message}
            </span>
          )}
        </label>

        <label className="col-span-full flex min-w-0 flex-col gap-1.5 text-sm text-[#303030]">
          <span>Description</span>
          <textarea
            {...register("description")}
            rows={3}
            placeholder="Add a description"
            className="min-h-[82px] w-full resize-y rounded-md border-2 border-[#929db0] bg-white px-[13px] py-[11px] text-[#242424] placeholder:text-[#8290a5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#203b5e]"
          />
        </label>

        <label className="flex min-w-0 flex-col gap-1.5 text-sm text-[#303030]">
          <span>Status</span>
          <select
            {...register("status")}
            className="min-h-12 w-full rounded-md border-2 border-[#929db0] bg-white px-[13px] py-[11px] text-[#242424] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#203b5e]"
          >
            <option value="To do">To do</option>
            <option value="In progress">In progress</option>
            <option value="Done">Done</option>
          </select>
        </label>

        <label className="flex min-w-0 flex-col gap-1.5 text-sm text-[#303030]">
          <span>Owner</span>
          <input
            {...register("owner")}
            aria-invalid={Boolean(errors.owner)}
            aria-describedby={errors.owner ? "task-owner-error" : undefined}
            placeholder="Enter task owner"
            className="min-h-12 w-full rounded-md border-2 border-[#929db0] bg-white px-[13px] py-[11px] text-[#242424] placeholder:text-[#8290a5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#203b5e] aria-invalid:border-[#b42318]"
          />
          {errors.owner && (
            <span className="text-[13px] text-[#b42318]" id="task-owner-error" role="alert">
              {errors.owner.message}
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
          {isSubmitting ? "Saving..." : task ? "Save changes" : "Save task"}
        </button>
      </div>
    </form>
  );
};

export default TaskForm;
