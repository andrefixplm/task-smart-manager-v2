module.exports = {
  apps: [
    {
      name: "tsm-v2",
      script: "server/index.ts",
      interpreter: "node",
      interpreter_args: "--import tsx",
      cwd: __dirname + "/..",
      instances: 1,
      exec_mode: "fork",
      max_memory_restart: "512M",
      env_file: ".env",
      error_file: "logs/api.err.log",
      out_file: "logs/api.out.log",
      merge_logs: true,
      time: true,
      restart_delay: 3000,
      max_restarts: 10,
    },
  ],
};
