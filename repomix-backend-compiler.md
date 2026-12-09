
This file is a merged representation of the entire codebase, combined into a single document by Repomix.
The content has been processed where security check has been disabled.

# File Summary

## Purpose
This file contains a packed representation of the entire repository's contents.
It is designed to be easily consumable by AI systems for analysis, code review,
or other automated processes.

## File Format
The content is organized as follows:
1. This summary section
2. Repository information
3. Directory structure
4. Repository files (if enabled)
5. Multiple file entries, each consisting of:
  a. A header with the file path (## File: path/to/file)
  b. The full contents of the file in a code block

## Usage Guidelines
- This file should be treated as read-only. Any changes should be made to the
  original repository files, not this packed version.
- When processing this file, use the file path to distinguish
  between different files in the repository.
- Be aware that this file may contain sensitive information. Handle it with
  the same level of security as you would the original repository.

## Notes
- Some files may have been excluded based on .gitignore rules and Repomix's configuration
- Binary files are not included in this packed representation. Please refer to the Repository Structure section for a complete list of file paths, including binary files
- Files matching patterns in .gitignore are excluded
- Files matching default ignore patterns are excluded
- Security check has been disabled - content may contain sensitive information
- Files are sorted by Git change count (files with more changes are at the bottom)

# Directory Structure
````
modules/
  compilerms/
    _src/
      config/
        languages/
          bash.jsonnet
          c.jsonnet
        compilerms.libsonnet
        config.jsonnet
      config.go
      default.nix
      error.go
      go.mod
      handler_factory.go
      handler.go
      main.go
      middleware.go
      run.go
      server.go
      test.go
    default.nix
  shlite/
    _src/
      default.nix
      go.mod
      main.go
    default.nix
    README.md
.gitignore
.golangci.yaml
devenv.lock
devenv.nix
devenv.yaml
flake.lock
flake.nix
go.work
go.work.sum
LICENSE
README.md
````

# Files

## File: modules/compilerms/_src/config/languages/bash.jsonnet
````
local compilerms = import '../compilerms.libsonnet';

{
  allowedFiles: ['*.sh'],

  toolchain: {
    bash: {
      name: '/usr/bin/bash',
      args: ['--version'],
    },
  },

  tests: {
    nothing: {
      input: '',
      output: '',
      files: { 'main.sh': '' },
    },

    hello: {
      input: '',
      output: 'Hello World!\n',
      files: { 'main.sh': 'echo "Hello World!"' },
    },

    input: {
      input: 'Hello World!\n',
      output: 'Enter greeting: Hello World!\n',

      files: { 'main.sh': |||
        echo -n "Enter greeting: "
        read greeting
        echo "$greeting"
      ||| },
    },

    source: {
      input: '',
      output: 'Hello World!\n',

      files: {
        'hello.sh': 'echo "Hello World!"',
        'main.sh': 'source /rodir/hello.sh',
      },
    },
  },

  compiler: null,

  program: compilerms.MkStep({
    shliteEnvs: ['PATH'],
    maxBytesInput: 8 << 10,
    maxBytesOutput: 16 << 10,

    systemdRunFlags: std.flattenArrays([
      ['--property', 'BindPaths={{ COMPILERMS_RUNDIR }}:/rundir'],
      ['--property', 'BindReadOnlyPaths=' + self.args[0]],
      ['--property', 'BindReadOnlyPaths=/lib'],
      ['--property', 'BindReadOnlyPaths=/lib64'],
      ['--property', 'BindReadOnlyPaths=/usr/lib'],
      ['--property', 'BindReadOnlyPaths=/usr/lib64'],
      ['--property', 'BindReadOnlyPaths={{ COMPILERMS_RODIR }}:/rodir'],
      ['--property', 'Environment=PATH=/usr/bin'],
      ['--property', 'WorkingDirectory=/rundir'],
      ['--property', |||
        SystemCallFilter=
          access
          arch_prctl
          brk
          clone
          close
          connect
          execve
          fcntl
          fstat
          futex
          getcwd
          getegid
          geteuid
          getgid
          getpgrp
          getpid
          getppid
          getrandom
          gettid
          getuid
          ioctl
          lseek
          madvise
          mmap
          mprotect
          nanosleep
          newfstatat
          openat
          pidfd_open
          pidfd_send_signal
          pipe2
          prctl
          pread64
          prlimit64
          read
          rseq
          rt_sigaction
          rt_sigprocmask
          rt_sigreturn
          sched_getaffinity
          set_robust_list
          set_tid_address
          sigaltstack
          socket
          uname
          wait4
          waitid
          write
      |||],
    ]),

    args: [
      '/usr/bin/bash',
      '--noprofile',
      '--norc',
      '/rodir/main.sh',
    ],
  }),
}
````

## File: modules/compilerms/_src/config/languages/c.jsonnet
````
local compilerms = import '../compilerms.libsonnet';

{
  allowedFiles: ['include/*.h', 'src/*.c'],

  toolchain: {
    as: {
      name: '/usr/bin/as',
      args: ['--version'],
    },

    gcc: {
      name: '/usr/bin/gcc',
      args: ['--version'],
    },

    ldd: {
      name: '/usr/bin/ldd',
      args: ['--version'],
    },
  },

  tests: {
    nothing: {
      input: '',
      output: '',
      files: { 'src/main.c': 'int main(void) { return 0; }' },
    },

    hello: {
      input: '',
      output: 'Hello World!\n',

      files: {
        'src/main.c': |||
          #include <stdio.h>

          int main(void) {
            puts("Hello World!");

            return 0;
          }
        |||,
      },
    },

    header: {
      input: '4',
      output: 'Enter a number: Hello Number 4!\n',

      files: {
        'include/hello.h': |||
          #include <stdio.h>
          #include <stdlib.h>

          void hello(void);

          void hello(void) {
            int n;

            printf("Enter a number: ");

            if (scanf("%d", &n) != 1) {
              exit(1);
            }

            printf("Hello Number %d!\n", n);
          }
        |||,

        'src/main.c': |||
          #include "hello.h"

          int main(void) {
            hello();

            return 0;
          }
        |||,
      },
    },
  },

  compiler: compilerms.MkStep({
    shliteEnvs: ['PATH'],
    maxBytesInput: 0,
    maxBytesOutput: 8 << 10,

    systemdRunFlags: std.flattenArrays([
      ['--property', 'BindPaths={{ COMPILERMS_RUNDIR }}:/rundir'],
      ['--property', 'BindReadOnlyPaths=' + self.args[0]],
      ['--property', 'BindReadOnlyPaths=/lib'],
      ['--property', 'BindReadOnlyPaths=/lib64'],
      ['--property', 'BindReadOnlyPaths=/usr/bin/as'],
      ['--property', 'BindReadOnlyPaths=/usr/bin/ld'],
      ['--property', 'BindReadOnlyPaths=/usr/include'],
      ['--property', 'BindReadOnlyPaths=/usr/lib'],
      ['--property', 'BindReadOnlyPaths=/usr/lib64'],
      ['--property', 'BindReadOnlyPaths={{ COMPILERMS_RODIR }}:/rodir'],
      ['--property', 'Environment=PATH=/usr/bin'],
      ['--property', 'WorkingDirectory=/rodir'],
      ['--property', |||
        SystemCallFilter=
          access
          arch_prctl
          brk
          chmod
          clone
          clone3
          close
          epoll_create1
          epoll_ctl
          epoll_pwait
          eventfd2
          execve
          faccessat2
          fcntl
          fstat
          futex
          getcwd
          getdents64
          getpid
          getppid
          getrandom
          getrusage
          gettid
          ioctl
          lseek
          madvise
          mmap
          mprotect
          munmap
          nanosleep
          newfstatat
          openat
          pidfd_open
          pidfd_send_signal
          pipe2
          prctl
          pread64
          prlimit64
          read
          readlink
          rseq
          rt_sigaction
          rt_sigprocmask
          rt_sigreturn
          sched_getaffinity
          set_robust_list
          set_tid_address
          sigaltstack
          sysinfo
          umask
          unlink
          wait4
          waitid
          write
      |||],
    ]),

    args: std.flattenArrays([
      ['/usr/bin/gcc'],
      ['-D_FORTIFY_SOURCE=3'],
      ['-I', '/rodir/include'],
      ['-O2'],
      ['-Wall'],
      ['-Walloc-zero'],
      ['-Walloca'],
      ['-Warray-bounds=2'],
      ['-Wbad-function-cast'],
      ['-Wcast-qual'],
      ['-Wconversion'],
      ['-Wdouble-promotion'],
      ['-Wduplicated-branches'],
      ['-Wduplicated-cond'],
      ['-Wenum-conversion'],
      ['-Werror'],
      ['-Wextra'],
      ['-Wformat-overflow=2'],
      ['-Wformat-truncation=2'],
      ['-Wformat=2'],
      ['-Wimplicit-fallthrough=5'],
      ['-Wjump-misses-init'],
      ['-Wl,-z,noexecstack'],
      ['-Wl,-z,now'],
      ['-Wl,-z,relro'],
      ['-Wlogical-op'],
      ['-Wmissing-declarations'],
      ['-Wmissing-prototypes'],
      ['-Wmissing-variable-declarations'],
      ['-Wnull-dereference'],
      ['-Wold-style-declaration'],
      ['-Wold-style-definition'],
      ['-Wpedantic'],
      ['-Wpointer-arith'],
      ['-Wpointer-sign'],
      ['-Wshadow'],
      ['-Wsign-conversion'],
      ['-Wstack-protector'],
      ['-Wstrict-prototypes'],
      ['-Wswitch-enum'],
      ['-Wundef'],
      ['-Wvla'],
      ['-Wvla-parameter'],
      ['-Wwrite-strings'],
      ['-fPIE'],
      ['-fanalyzer'],
      ['-fno-omit-frame-pointer'],
      ['-fno-sanitize-recover=all'],
      ['-fsanitize=undefined'],
      ['-fstack-clash-protection'],
      ['-fstack-protector-strong'],
      ['-g'],
      ['-lm'],
      ['-o', '/rundir/program'],
      ['-pie'],
      ['-std=c23'],
      ['/rodir/src/*'],
    ]),
  }),

  program: compilerms.MkStep({
    shliteEnvs: [],
    maxBytesInput: 8 << 10,
    maxBytesOutput: 8 << 10,
    args: ['/rundir/program'],

    systemdRunFlags: std.flattenArrays([
      ['--property', 'BindReadOnlyPaths=/lib'],
      ['--property', 'BindReadOnlyPaths=/lib64'],
      ['--property', 'BindReadOnlyPaths=/usr/lib'],
      ['--property', 'BindReadOnlyPaths=/usr/lib64'],
      ['--property', 'BindReadOnlyPaths={{ COMPILERMS_RUNDIR }}:/rundir'],
      ['--property', 'WorkingDirectory=/rundir'],
      ['--property', |||
        SystemCallFilter=
          access
          arch_prctl
          brk
          clone
          close
          execve
          fcntl
          fstat
          futex
          getpid
          getppid
          getrandom
          gettid
          madvise
          mmap
          mprotect
          nanosleep
          newfstatat
          openat
          pidfd_open
          pidfd_send_signal
          pipe2
          prctl
          pread64
          prlimit64
          read
          rseq
          rt_sigaction
          rt_sigprocmask
          rt_sigreturn
          sched_getaffinity
          set_robust_list
          set_tid_address
          sigaltstack
          waitid
      |||],
    ]),
  }),
}
````

## File: modules/compilerms/_src/config/compilerms.libsonnet
````
local systemdRun = {
  name: '/usr/bin/systemd-run',

  args: std.flattenArrays([
    ['--collect'],
    ['--nice', '19'],
    ['--no-ask-password'],
    ['--pipe'],
    ['--property', 'CPUQuota=100%'],
    ['--property', 'CapabilityBoundingSet='],
    ['--property', 'IgnoreSIGPIPE=false'],
    ['--property', 'KeyringMode=private'],
    ['--property', 'LimitCORE=0'],
    ['--property', 'LimitCPU=5'],
    ['--property', 'LimitFSIZE=25M'],
    ['--property', 'LimitLOCKS=0'],
    ['--property', 'LimitMEMLOCK=0'],
    ['--property', 'LimitMSGQUEUE=0'],
    ['--property', 'LimitNICE=19'],
    ['--property', 'LimitRTPRIO=0'],
    ['--property', 'LimitRTTIME=0'],
    ['--property', 'LimitSIGPENDING=64'],
    ['--property', 'LockPersonality=true'],
    ['--property', 'MemoryHigh=950M'],
    ['--property', 'MemoryMax=1024M'],
    ['--property', 'MountAPIVFS=false'],
    ['--property', 'NoNewPrivileges=true'],
    ['--property', 'PrivateDevices=true'],
    ['--property', 'PrivateIPC=true'],
    ['--property', 'PrivateMounts=true'],
    ['--property', 'PrivateNetwork=true'],
    ['--property', 'PrivatePIDs=true'],
    ['--property', 'PrivateTmp=true'],
    ['--property', 'PrivateUsers=true'],
    ['--property', 'ProcSubset=pid'],
    ['--property', 'ProtectClock=true'],
    ['--property', 'ProtectControlGroups=true'],
    ['--property', 'ProtectHostname=true'],
    ['--property', 'ProtectKernelLogs=true'],
    ['--property', 'ProtectKernelModules=true'],
    ['--property', 'ProtectKernelTunables=true'],
    ['--property', 'ProtectProc=noaccess'],
    ['--property', 'RemoveIPC=true'],
    ['--property', 'RestrictNamespaces=true'],
    ['--property', 'RestrictRealtime=true'],
    ['--property', 'RestrictSUIDSGID=true'],
    ['--property', 'RuntimeMaxSec=5'],
    ['--property', 'SystemCallArchitectures=native'],
    ['--property', 'SystemCallErrorNumber=EPERM'],
    ['--property', 'SystemCallFilter=access'],
    ['--property', 'TasksMax=64'],
    ['--property', 'TemporaryFileSystem=/:ro'],
    ['--property', 'UMask=0077'],
    ['--property', 'WorkingDirectory=/'],
    ['--quiet'],
    ['--user'],
  ]),
};

local strace = {
  name: '/usr/bin/strace',

  systemdRunFlags: std.flattenArrays([
    ['--property', 'BindReadOnlyPaths=' + self.name],
    ['--property', 'BindReadOnlyPaths=/lib'],
    ['--property', 'BindReadOnlyPaths=/lib64'],
    ['--property', 'BindReadOnlyPaths=/usr/lib'],
    ['--property', 'BindReadOnlyPaths=/usr/lib64'],
    ['--property', 'SystemCallFilter='],
  ]),

  args: std.flattenArrays([
    ['--follow-forks'],
    ['--summary-columns', 'name'],
    ['--summary-only'],
    ['--summary-sort-by', 'name'],
  ]),
};

local shlite = {
  name: '/home/andrieee44/.local/bin/shlite',
  systemdRunFlags: ['--property', 'BindReadOnlyPaths=' + self.name],
};

{
  MkStep(cfg):: {
    assert std.isObject(cfg),
    assert std.isArray(cfg.shliteEnvs),
    assert std.isNumber(cfg.maxBytesInput),
    assert std.isNumber(cfg.maxBytesOutput),
    assert std.isArray(cfg.systemdRunFlags),
    assert std.isArray(cfg.args),

    local mkArgs(debug) = std.flattenArrays([
      systemdRun.args,
      shlite.systemdRunFlags,
      cfg.systemdRunFlags,
      if debug then strace.systemdRunFlags else [],
      ['--'],
      if debug then [strace.name] + strace.args + ['--'] else [],
      [shlite.name, std.join(':', cfg.shliteEnvs)],
      cfg.args,
    ]),

    displayName: cfg.args[0],
    name: systemdRun.name,
    maxBytesInput: cfg.maxBytesInput,
    maxBytesOutput: cfg.maxBytesOutput,

    args: {
      prod: mkArgs(false),
      debug: mkArgs(true),
    },
  },
}
````

## File: modules/compilerms/_src/config/config.jsonnet
````
{
  languages: {
    bash: import 'languages/bash.jsonnet',
    c: import 'languages/c.jsonnet',
  },
}
````

## File: modules/compilerms/_src/config.go
````go
package main

import (
	"encoding/json/v2"
	"time"

	"github.com/go-playground/validator/v10"
	"github.com/google/go-jsonnet"
)

type duration struct {
	time.Duration
}

func (d duration) MarshalText() ([]byte, error) {
	return []byte(d.String()), nil
}

func (d *duration) UnmarshalText(b []byte) error {
	var err error

	d.Duration, err = time.ParseDuration(string(b))

	return err
}

type testConfig struct {
	Files  map[string]string `json:"files"   validate:"required"`
	Input  string            `json:"input"`
	Output string            `json:"output"`
}

type stepConfig struct {
	DisplayName string `json:"displayName"     validate:"required"`
	Name        string `json:"name"            validate:"required"`

	Args struct {
		Prod  []string `json:"prod"  validate:"required"`
		Debug []string `json:"debug" validate:"required"`
	} `json:"args"`

	MaxBytesInput  int `json:"maxBytesInput"`
	MaxBytesOutput int `json:"maxBytesOutput"`
}

type cmdConfig struct {
	Name string   `json:"name" validate:"required"`
	Args []string `json:"args" validate:"required"`
}

type langConfig struct {
	Compiler     *stepConfig            `json:"compiler"`
	Program      *stepConfig            `json:"program"      validate:"required"`
	Toolchain    map[string]*cmdConfig  `json:"toolchain"    validate:"required,min=1,dive,required"`
	Tests        map[string]*testConfig `json:"tests"        validate:"required,min=1,dive,required"`
	AllowedFiles []string               `json:"allowedFiles" validate:"required"`
}

type httpConfig struct {
	Address           string   `json:"address"           validate:"hostname_port"`
	AllowedOrigins    []string `json:"allowedOrigins"    validate:"required,min=1"`
	IdleTimeout       duration `json:"idleTimeout"       validate:"required"`
	ReadHeaderTimeout duration `json:"readHeaderTimeout" validate:"required"`
	ReadTimeout       duration `json:"readTimeout"       validate:"required"`
	WriteTimeout      duration `json:"writeTimeout"      validate:"required"`
	MaxBytesReader    int64    `json:"maxBytesReader"    validate:"required"`
	MaxHeaderBytes    int      `json:"maxHeaderBytes"    validate:"required"`
}

type config struct {
	HTTP            *httpConfig            `json:"http"            validate:"required"`
	Languages       map[string]*langConfig `json:"languages"       validate:"required,min=1,dive,required"`
	MaxRunningSteps int64                  `json:"maxRunningSteps" validate:"required"`
}

func defaultConfig() *config {
	return &config{
		HTTP: &httpConfig{
			Address:           "localhost:8080",
			MaxBytesReader:    16 << 10,
			MaxHeaderBytes:    4 << 10,
			IdleTimeout:       duration{30 * time.Second},
			ReadHeaderTimeout: duration{5 * time.Second},
			ReadTimeout:       duration{10 * time.Second},
			WriteTimeout:      duration{30 * time.Second},
			AllowedOrigins:    []string{"*"},
		},

		MaxRunningSteps: 4,
		Languages:       nil,
	}
}

func newConfig(path string) (*config, error) {
	var (
		cfg  *config
		data string
		err  error
	)

	cfg = defaultConfig()

	data, err = jsonnet.MakeVM().EvaluateFile(path)
	if err != nil {
		return nil, err
	}

	err = json.Unmarshal([]byte(data), cfg, json.RejectUnknownMembers(true))
	if err != nil {
		return nil, err
	}

	return cfg, validator.New(
		validator.WithRequiredStructEnabled(),
		validator.WithTagNameFuncBlankOmit(),
	).Struct(cfg)
}
````

## File: modules/compilerms/_src/default.nix
````nix
{ lib, pkgs }:
pkgs.pkgsStatic.buildGoModule {
  name = "compilerms";
  src = ./.;
  vendorHash = "sha256-1JWKB9gsedYFQk0Qasd+Ql2rdSsJBcb6YZapnECtdXo=";

  meta = {
    description = "compilerms - a compiler microservice";
    homepage = "https://github.com/andrieee44/compilerms";
    license = lib.licenses.agpl3Plus;
    mainProgram = "compilerms";
  };
}
````

## File: modules/compilerms/_src/error.go
````go
package main

type statusError struct {
	err        error
	httpStatus int
}

func (e *statusError) Error() string { return e.err.Error() }
func (e *statusError) Unwrap() error { return e.err }

func newStatusError(httpStatus int, err error) *statusError {
	return &statusError{
		httpStatus: httpStatus,
		err:        err,
	}
}

type testError struct {
	req *testRequest
	err error
}

func (e *testError) Error() string { return e.err.Error() }
func (e *testError) Unwrap() error { return e.err }

func newTestError(req *testRequest, err error) *testError {
	return &testError{
		req: req,
		err: err,
	}
}
````

## File: modules/compilerms/_src/go.mod
````
module github.com/andrieee44/compilerms/modules/compilerms

go 1.27.3

require (
	github.com/cli/go-gh/v2 v2.17.0
	github.com/coder/websocket v1.8.15
	github.com/go-playground/validator/v10 v10.30.6
	github.com/google/go-jsonnet v0.22.0
	github.com/lmittmann/tint v1.2.1
	github.com/nanmu42/limitio v1.0.0
	github.com/rs/cors v1.11.1
	golang.org/x/sync v0.25.0
	golang.org/x/sys v0.50.0
)

require (
	github.com/gabriel-vasile/mimetype v1.4.16 // indirect
	github.com/go-playground/locales v0.14.2 // indirect
	github.com/go-playground/universal-translator v0.18.2 // indirect
	github.com/leodido/go-urn v1.5.0 // indirect
	go.yaml.in/yaml/v2 v2.4.5 // indirect
	golang.org/x/crypto v0.59.0 // indirect
	golang.org/x/text v0.44.0 // indirect
	sigs.k8s.io/yaml v1.6.0 // indirect
)
````

## File: modules/compilerms/_src/handler_factory.go
````go
package main

import (
	"encoding/json/v2"
	"errors"
	"log/slog"
	"net/http"
)

func logHandlerError(r *http.Request, err error) {
	slog.Error(r.Method+" "+r.URL.String(), "error", err)
}

func newJSONHandler[T any](
	fn func(http.ResponseWriter, *http.Request) (*T, error),
) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		var (
			resp      *T
			status    int
			ok        bool
			statusErr *statusError
			err       error
		)

		resp, err = fn(w, r)
		if err != nil {
			status = http.StatusInternalServerError

			statusErr, ok = errors.AsType[*statusError](err)
			if ok {
				status = statusErr.httpStatus
			}

			http.Error(w, http.StatusText(status), status)
			logHandlerError(r, err)

			return
		}

		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusOK)

		err = json.MarshalWrite(w, resp)
		if err != nil {
			logHandlerError(r, err)
		}
	})
}
````

## File: modules/compilerms/_src/handler.go
````go
package main

import (
	"encoding/json/v2"
	"net/http"
)

func newInfoHandler(cfg *config) http.Handler {
	return newJSONHandler(func(
		_ http.ResponseWriter,
		r *http.Request,
	) (*runInfoResponse, error) {
		return runInfo(r.Context(), &runInfoRequest{cfg: cfg})
	})
}

func newAllowedFilesHandler(langCfg *langConfig) http.Handler {
	type response struct {
		AllowedFiles []string `json:"allowedFiles"`
	}

	return newJSONHandler(func(
		_ http.ResponseWriter,
		_ *http.Request,
	) (*response, error) {
		return &response{AllowedFiles: langCfg.AllowedFiles}, nil
	})
}

func newBatchHandler(httpCfg *httpConfig, langCfg *langConfig) http.Handler {
	return newJSONHandler(func(
		w http.ResponseWriter,
		r *http.Request,
	) (*runBatchResponse, error) {
		var (
			req runBatchRequest
			err error
		)

		r.Body = http.MaxBytesReader(w, r.Body, httpCfg.MaxBytesReader)
		defer func() { _ = r.Body.Close() }()

		err = json.UnmarshalRead(r.Body, &req, json.RejectUnknownMembers(true))
		if err != nil {
			return nil, newStatusError(http.StatusBadRequest, err)
		}

		req.langCfg = langCfg
		req.debug = false

		return runBatch(r.Context(), &req)
	})
}
````

## File: modules/compilerms/_src/main.go
````go
package main

import (
	"errors"
	"fmt"
	"log/slog"
	"os"

	"github.com/lmittmann/tint"
	"golang.org/x/sync/semaphore"
)

var sem *semaphore.Weighted

func run() error {
	var (
		cfgPath string
		cfg     *config
		err     error
	)

	slog.SetDefault(slog.New(tint.NewTextHandler(os.Stderr, nil)))

	if len(os.Args) < 2 {
		return errors.New("missing configuration file path argument")
	}

	cfgPath = os.Args[1]

	cfg, err = newConfig(cfgPath)
	if err != nil {
		return err
	}

	sem = semaphore.NewWeighted(cfg.MaxRunningSteps)

	err = testServer(cfg)
	if err != nil {
		return err
	}

	return startServer(cfg)
}

func main() {
	var err error

	err = run()
	if err != nil {
		fmt.Fprintf(os.Stderr, `compilerms: %v

Usage:   compilerms <CONFIG_FILE>
Example: compilerms ~/.config/compilerms/config.jsonnet
`, err)

		os.Exit(1)
	}
}
````

## File: modules/compilerms/_src/middleware.go
````go
package main

import (
	"net/http"

	"github.com/rs/cors"
)

func newCORSMiddleware(httpCfg *httpConfig) func(http.Handler) http.Handler {
	return cors.New(cors.Options{
		AllowedHeaders: []string{"Content-Type"},
		AllowedMethods: []string{"GET", "POST", "OPTIONS"},
		AllowedOrigins: httpCfg.AllowedOrigins,
	}).Handler
}
````

## File: modules/compilerms/_src/run.go
````go
package main

import (
	"bytes"
	"context"
	"errors"
	"fmt"
	"io"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"time"

	"github.com/nanmu42/limitio"
	"golang.org/x/sys/unix"
)

func newLimitReader(r io.Reader, limit int) io.Reader {
	if r == nil {
		return nil
	}

	return limitio.NewReader(r, limit, false)
}

func newLimitWriter(w io.Writer, limit int) io.Writer {
	if w == nil {
		return nil
	}

	return limitio.NewWriter(w, limit, false)
}

func checkFiles(files map[string]string, allowed []string) error {
	var (
		fileName, pattern string
		goodFile, ok      bool
		err               error
	)

	for fileName = range files {
		goodFile = false

		for _, pattern = range allowed {
			ok, err = filepath.Match(pattern, fileName)
			if err != nil {
				return err
			}

			if ok {
				goodFile = true

				break
			}
		}

		if !goodFile {
			return newStatusError(
				http.StatusUnprocessableEntity,
				fmt.Errorf("%s: bad fileName", fileName),
			)
		}
	}

	return nil
}

func mkTmpFiles(langCfg *langConfig, files map[string]string) (string, error) {
	var (
		tmpDir, dirName, fileName, fileContent string
		root                                   *os.Root
		err                                    error
	)

	err = checkFiles(files, langCfg.AllowedFiles)
	if err != nil {
		return "", err
	}

	tmpDir, err = os.MkdirTemp("", "compilerms-*")
	if err != nil {
		return "", err
	}

	defer func() {
		if err != nil {
			_ = os.RemoveAll(tmpDir)
		}
	}()

	root, err = os.OpenRoot(tmpDir)
	if err != nil {
		return "", err
	}

	defer func() { _ = root.Close() }()

	for _, dirName = range []string{"rodir", "rundir"} {
		err = root.Mkdir(dirName, 0700)
		if err != nil {
			return "", err
		}
	}

	for fileName, fileContent = range files {
		err = root.MkdirAll(
			filepath.Join("rodir", filepath.Dir(fileName)),
			0700,
		)
		if err != nil {
			return "", err
		}

		err = root.WriteFile(
			filepath.Join("rodir", fileName),
			[]byte(fileContent),
			0400,
		)
		if err != nil {
			return "", err
		}
	}

	return tmpDir, nil
}

func newCommand(ctx context.Context, name string, arg ...string) *exec.Cmd {
	var cmd *exec.Cmd

	cmd = exec.CommandContext(ctx, name, arg...)
	cmd.WaitDelay = 100 * time.Millisecond

	cmd.Cancel = func() error {
		return unix.Kill(-cmd.Process.Pid, unix.SIGKILL)
	}

	cmd.SysProcAttr = &unix.SysProcAttr{
		Pdeathsig: unix.SIGKILL,
		Setpgid:   true,
	}

	return cmd
}

func newArgs(templateArgs []string, tmpDir string) []string {
	var (
		replacer *strings.Replacer
		args     []string
		arg      string
	)

	replacer = strings.NewReplacer(
		"{{ COMPILERMS_RODIR }}", filepath.Join(tmpDir, "rodir"),
		"{{ COMPILERMS_RUNDIR }}", filepath.Join(tmpDir, "rundir"),
	)

	args = make([]string, 0, len(templateArgs))
	for _, arg = range templateArgs {
		args = append(args, replacer.Replace(arg))
	}

	return args
}

type runStepRequest struct {
	input   io.Reader
	output  io.Writer
	stepCfg *stepConfig
	tmpDir  string
	debug   bool
}

type runStepResponse struct {
	status int
}

func runStep(
	ctx context.Context,
	req *runStepRequest,
) (*runStepResponse, error) {
	var (
		args    []string
		cmd     *exec.Cmd
		ok      bool
		exitErr *exec.ExitError
		err     error
	)

	err = sem.Acquire(ctx, 1)
	if err != nil {
		return nil, err
	}

	defer sem.Release(1)

	if !req.debug {
		args = newArgs(req.stepCfg.Args.Prod, req.tmpDir)
	} else {
		args = newArgs(req.stepCfg.Args.Debug, req.tmpDir)
	}

	cmd = newCommand(ctx, req.stepCfg.Name, args...)
	cmd.Stdin = newLimitReader(req.input, req.stepCfg.MaxBytesInput)
	cmd.Stdout = newLimitWriter(req.output, req.stepCfg.MaxBytesOutput)
	cmd.Stderr = cmd.Stdout

	err = cmd.Run()
	if err != nil {
		exitErr, ok = errors.AsType[*exec.ExitError](err)
		if ok {
			return &runStepResponse{status: exitErr.ExitCode()}, nil
		}

		return nil, err
	}

	return &runStepResponse{status: 0}, nil
}

func runToolchain(
	ctx context.Context,
	langCfg *langConfig,
) (map[string]string, error) {
	var (
		toolchain map[string]string
		cmdName   string
		cmdCfg    *cmdConfig
		output    []byte
		err       error
	)

	toolchain = make(map[string]string, len(langCfg.Toolchain))

	for cmdName, cmdCfg = range langCfg.Toolchain {
		output, err = newCommand(
			ctx,
			cmdCfg.Name,
			cmdCfg.Args...,
		).CombinedOutput()
		if err != nil {
			return nil, err
		}

		toolchain[cmdName] = string(output)
	}

	return toolchain, nil
}

type infoResponse struct {
	Toolchain    map[string]string `json:"toolchain"`
	AllowedFiles []string          `json:"allowedFiles"`
}

type runInfoRequest struct {
	cfg *config
}

type runInfoResponse struct {
	Info map[string]infoResponse `json:"info"`
}

func runInfo(
	ctx context.Context,
	req *runInfoRequest,
) (*runInfoResponse, error) {
	var (
		resp     *runInfoResponse
		langName string
		langCfg  *langConfig
		info     infoResponse
		err      error
	)

	resp = &runInfoResponse{
		Info: make(map[string]infoResponse, len(req.cfg.Languages)),
	}

	for langName, langCfg = range req.cfg.Languages {
		info.Toolchain, err = runToolchain(ctx, langCfg)
		if err != nil {
			return nil, err
		}

		info.AllowedFiles = langCfg.AllowedFiles
		resp.Info[langName] = info
	}

	return resp, nil
}

type runBatchRequest struct {
	Files   map[string]string `json:"files"`
	langCfg *langConfig
	Input   string `json:"input"`
	debug   bool
}

type runBatchResponse struct {
	Toolchain map[string]string `json:"toolchain"`
	Name      string            `json:"name"`
	Output    string            `json:"output"`
	Status    int               `json:"status"`
}

func runBatch(
	ctx context.Context,
	req *runBatchRequest,
) (*runBatchResponse, error) {
	var (
		toolchain map[string]string
		tmpDir    string
		buf       bytes.Buffer
		resp      *runStepResponse
		err       error
	)

	toolchain, err = runToolchain(ctx, req.langCfg)
	if err != nil {
		return nil, err
	}

	tmpDir, err = mkTmpFiles(req.langCfg, req.Files)
	if err != nil {
		return nil, err
	}

	defer func() { _ = os.RemoveAll(tmpDir) }()

	if req.langCfg.Compiler != nil {
		resp, err = runStep(ctx, &runStepRequest{
			stepCfg: req.langCfg.Compiler,
			tmpDir:  tmpDir,
			input:   nil,
			output:  &buf,
			debug:   req.debug,
		})
		if err != nil {
			return nil, err
		}

		if resp.status != 0 {
			return &runBatchResponse{
				Toolchain: toolchain,
				Name:      req.langCfg.Compiler.DisplayName,
				Output:    buf.String(),
				Status:    resp.status,
			}, nil
		}
	}

	resp, err = runStep(ctx, &runStepRequest{
		stepCfg: req.langCfg.Program,
		tmpDir:  tmpDir,
		input:   strings.NewReader(req.Input),
		output:  &buf,
		debug:   req.debug,
	})
	if err != nil {
		return nil, err
	}

	return &runBatchResponse{
		Toolchain: toolchain,
		Name:      req.langCfg.Program.DisplayName,
		Output:    buf.String(),
		Status:    resp.status,
	}, nil
}
````

## File: modules/compilerms/_src/server.go
````go
package main

import (
	"log/slog"
	"net/http"
)

func newServer(cfg *config) *http.Server {
	var (
		mux      *http.ServeMux
		langName string
		langCfg  *langConfig
		srv      http.Server
	)

	mux = http.NewServeMux()
	mux.Handle("GET /", newInfoHandler(cfg))

	for langName, langCfg = range cfg.Languages {
		mux.Handle("POST /"+langName, newBatchHandler(cfg.HTTP, langCfg))

		mux.Handle(
			"GET /"+langName+"/allowedFiles",
			newAllowedFilesHandler(langCfg),
		)
	}

	srv = http.Server{
		Addr:              cfg.HTTP.Address,
		Handler:           newCORSMiddleware(cfg.HTTP)(mux),
		IdleTimeout:       cfg.HTTP.IdleTimeout.Duration,
		MaxHeaderBytes:    cfg.HTTP.MaxHeaderBytes,
		Protocols:         new(http.Protocols),
		ReadHeaderTimeout: cfg.HTTP.ReadHeaderTimeout.Duration,
		ReadTimeout:       cfg.HTTP.ReadTimeout.Duration,
		WriteTimeout:      cfg.HTTP.WriteTimeout.Duration,
	}

	srv.Protocols.SetHTTP1(true)

	return &srv
}

func startServer(cfg *config) error {
	slog.Info("starting compiler microservice")

	return newServer(cfg).ListenAndServe()
}
````

## File: modules/compilerms/_src/test.go
````go
package main

import (
	"bytes"
	"context"
	"encoding/json/v2"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"os"

	"github.com/cli/go-gh/v2/pkg/jsonpretty"
	"golang.org/x/sync/errgroup"
)

func compareStatus(got, exp int) error {
	if got == exp {
		return nil
	}

	return fmt.Errorf(
		"expected %d (%s), got %d (%s)",
		exp, http.StatusText(exp),
		got, http.StatusText(got),
	)
}

func printJSON(value any) error {
	var (
		reader io.Reader
		buf    []byte
		err    error
	)

	switch value := value.(type) {
	case io.Reader:
		reader = value
	default:
		buf, err = json.Marshal(value)
		if err != nil {
			return err
		}

		reader = bytes.NewReader(buf)
	}

	return jsonpretty.Format(os.Stderr, reader, "  ", true)
}

type testRequest struct {
	client   *http.Client
	langCfg  *langConfig
	testCfg  *testConfig
	url      string
	langName string
	testName string
}

func debugBatch(req *testRequest) (any, error) {
	return runBatch(context.Background(), &runBatchRequest{
		Files:   req.testCfg.Files,
		Input:   req.testCfg.Input,
		langCfg: req.langCfg,
		debug:   true,
	})
}

func testBatch(ctx context.Context, req *testRequest) error {
	var (
		buf           bytes.Buffer
		httpReq       *http.Request
		httpResp      *http.Response
		runResp       runBatchResponse
		debugErr, err error
	)

	err = json.MarshalWrite(&buf, runBatchRequest{
		Files: req.testCfg.Files,
		Input: req.testCfg.Input,
	})
	if err != nil {
		return err
	}

	httpReq, err = http.NewRequestWithContext(
		ctx,
		http.MethodPost,
		req.url+"/"+req.langName,
		&buf,
	)
	if err != nil {
		return err
	}

	httpResp, err = req.client.Do(httpReq)
	if err != nil {
		return err
	}

	defer func() { _ = httpResp.Body.Close() }()

	err = compareStatus(httpResp.StatusCode, http.StatusOK)
	if err != nil {
		return err
	}

	err = json.UnmarshalRead(httpResp.Body, &runResp)
	if err != nil {
		return err
	}

	if runResp.Status != 0 {
		debugErr = printJSON(runResp)
		if debugErr != nil {
			return debugErr
		}

		return fmt.Errorf("exit status %d", runResp.Status)
	}

	if runResp.Output != req.testCfg.Output {
		return fmt.Errorf(
			"expected %q, got %q",
			req.testCfg.Output, runResp.Output,
		)
	}

	return nil
}

func testInfo(client *http.Client, url string) error {
	var (
		resp *http.Response
		err  error
	)

	resp, err = client.Get(url)
	if err != nil {
		return err
	}

	defer func() { _ = resp.Body.Close() }()

	return compareStatus(resp.StatusCode, http.StatusOK)
}

func testLanguages(
	languagesCfg map[string]*langConfig,
	client *http.Client,
	url string,
) error {
	var (
		eg            *errgroup.Group
		ctx           context.Context
		resp          any
		ok            bool
		testErr       *testError
		debugErr, err error
	)

	slog.Info("running tests concurrently")
	eg, ctx = errgroup.WithContext(context.Background())
	eg.Go(func() error { return testInfo(client, url) })

	for langName, langCfg := range languagesCfg {
		for testName, testCfg := range langCfg.Tests {
			eg.Go(func() error {
				var (
					req *testRequest
					err error
				)

				req = &testRequest{
					client:   client,
					url:      url,
					langName: langName,
					testName: testName,
					langCfg:  langCfg,
					testCfg:  testCfg,
				}

				err = testBatch(ctx, req)
				if err != nil {
					return newTestError(req, err)
				}

				return nil
			})
		}
	}

	err = eg.Wait()
	if err != nil {
		testErr, ok = err.(*testError)
		if !ok {
			return err
		}

		slog.Error(
			"failed test, running debug",
			"lang", testErr.req.langName,
			"test", testErr.req.testName,
			"error", err,
		)

		resp, debugErr = debugBatch(testErr.req)
		if debugErr != nil {
			slog.Error(
				"failed debug",
				"lang", testErr.req.langName,
				"test", testErr.req.testName,
				"error", debugErr,
			)

			return debugErr
		}

		debugErr = printJSON(resp)
		if debugErr != nil {
			slog.Error(
				"failed to print debug output",
				"lang", testErr.req.langName,
				"test", testErr.req.testName,
				"error", debugErr,
			)

			return debugErr
		}

		return err
	}

	slog.Info("all tests passed")

	return nil
}

func testServer(cfg *config) error {
	var testSrv *httptest.Server

	testSrv = httptest.NewUnstartedServer(nil)
	testSrv.Config = newServer(cfg)
	testSrv.Start()
	defer testSrv.Close()

	return testLanguages(cfg.Languages, testSrv.Client(), testSrv.URL)
}
````

## File: modules/compilerms/default.nix
````nix
{
  perSystem =
    { pkgs, self', ... }:
    let
      compilerms = self'.packages.compilerms;
    in
    {
      checks.compilerms = compilerms;
      packages.compilerms = pkgs.callPackage ./_src { };

      apps.compilerms = {
        inherit (compilerms) meta;
        program = compilerms;
      };
    };
}
````

## File: modules/shlite/_src/default.nix
````nix
{ lib, pkgs }:
pkgs.pkgsStatic.buildGoModule {
  name = "shlite";
  src = ./.;
  vendorHash = "sha256-3/tNPMYKxKjwprceoPRjRJuTNBwJSJE4LD8grnh+haI=";

  meta = {
    description = "shlite - shell-free wrapper with globbing and env filtering";
    homepage = "https://github.com/andrieee44/compilerms";
    license = lib.licenses.agpl3Plus;
    mainProgram = "shlite";
  };
}
````

## File: modules/shlite/_src/go.mod
````
module github.com/andrieee44/compilerms/modules/shlite

go 1.27.3

require golang.org/x/sys v0.50.0
````

## File: modules/shlite/_src/main.go
````go
package main

import (
	"errors"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"time"

	"golang.org/x/sys/unix"
)

func expand(args []string) ([]string, error) {
	var (
		newArgs, matches []string
		arg              string
		err              error
	)

	newArgs = make([]string, 0, len(args))

	for _, arg = range args {
		matches, err = filepath.Glob(arg)
		if err != nil {
			return nil, err
		}

		if len(matches) == 0 {
			newArgs = append(newArgs, arg)

			continue
		}

		newArgs = append(newArgs, matches...)
	}

	return newArgs, nil
}

func newEnv(keys string) []string {
	var (
		env []string
		i   int
	)

	env = strings.Split(keys, ":")

	for i = range env {
		if env[i] != "" {
			env[i] = fmt.Sprintf("%s=%s", env[i], os.Getenv(env[i]))
		}
	}

	return env
}

func run() error {
	var (
		cmd     *exec.Cmd
		args    []string
		ok      bool
		exitErr *exec.ExitError
		err     error
	)

	if len(os.Args) < 3 {
		return errors.New("missing arguments")
	}

	args, err = expand(os.Args[2:])
	if err != nil {
		return err
	}

	cmd = exec.Command(args[0], args[1:]...)
	cmd.Stdin = os.Stdin
	cmd.Stdout = os.Stdout
	cmd.Stderr = os.Stderr
	cmd.WaitDelay = 100 * time.Millisecond
	cmd.SysProcAttr = &unix.SysProcAttr{Pdeathsig: unix.SIGKILL}
	cmd.Env = newEnv(os.Args[1])

	err = cmd.Run()
	if err != nil {
		exitErr, ok = errors.AsType[*exec.ExitError](err)
		if ok {
			os.Exit(exitErr.ExitCode())
		}

		return err
	}

	return nil
}

func main() {
	var err error

	err = run()
	if err != nil {
		fmt.Fprintf(
			os.Stderr,
			`shlite: %v

Usage:   shlite <ENV_KEY>[:<ENV_KEY>...] <PROGRAM> [ARG]...
Example: shlite PATH echo *
         shlite PATH echo \*
         shlite PATH:HOME:PWD env
`, err)

		os.Exit(1)
	}
}
````

## File: modules/shlite/default.nix
````nix
{
  perSystem =
    { pkgs, self', ... }:
    let
      shlite = self'.packages.shlite;
    in
    {
      checks.shlite = shlite;
      packages.shlite = pkgs.callPackage ./_src { };

      apps.shlite = {
        inherit (shlite) meta;
        program = shlite;
      };
    };
}
````

## File: modules/shlite/README.md
````markdown
# shlite

## NAME

shlite - shell-free wrapper with globbing and env filtering

## SYNOPSIS

```shell
nix run github:andrieee44/compilerms#shlite -- <ENV_KEY>[:<ENV_KEY>...] <PROGRAM> [ARG]...
```

```shell
shlite <ENV_KEY>[:<ENV_KEY>...] <PROGRAM> [ARG]...
```

## DESCRIPTION

`shlite` is a wrapper that performs glob expansion and environment variable
filtering before executing a program. It allows programs such as `gcc` to be
invoked with glob patterns without relying on a system shell.

The first argument is a colon-separated list of environment variable names.
Only the listed variables are passed through to the executed program. All
others are removed from its environment. The remaining arguments specify the
program to run and its arguments, with glob patterns expanded by `shlite`
itself.

This was custom made for the
[compilerms](https://github.com/andrieee44/compilerms) compiler microservice.

## EXAMPLES

```shell
nix run github:andrieee44/compilerms#shlite -- PATH echo *
```

```shell
shlite PATH echo \*
```

```shell
shlite PATH:HOME:PWD env
```

## REPORTING BUGS

Open a GitHub issue at
[github.com/andrieee44/compilerms](https://github.com/andrieee44/compilerms/issues).

## COPYRIGHT

See [`LICENSE`](./../../LICENSE). Uses
[AGPLv3 or later](https://www.gnu.org/licenses/agpl-3.0.html).

## SEE ALSO

- [GitHub repository](https://github.com/andrieee44/compilerms)
- [Nix flakes](https://wiki.nixos.org/wiki/Flakes)
- [Nix](https://nixos.org/)
- [Rust](https://www.rust-lang.org/)
- [compilerms](./../../README.md)
````

## File: .gitignore
````
# Devenv
.devenv*
devenv.local.nix
devenv.local.yaml

# direnv
.direnv

# pre-commit
.pre-commit-config.yaml
````

## File: .golangci.yaml
````yaml
---
version: "2"
linters:
  settings:
    govet:
      enable:
        - fieldalignment
    staticcheck:
      checks:
        - "all"
        - "-S1021"
````

## File: devenv.lock
````
{
  "nodes": {
    "devenv": {
      "locked": {
        "dir": "src/modules",
        "lastModified": 1795229503,
        "narHash": "sha256-FTGzSZYleBgDbPCyeYAnhL5tltIMqxGDxvyEfkw+uXU=",
        "owner": "cachix",
        "repo": "devenv",
        "rev": "ba35fb7169f0a768075e91efab82dce0db31b536",
        "type": "github"
      },
      "original": {
        "dir": "src/modules",
        "owner": "cachix",
        "repo": "devenv",
        "type": "github"
      }
    },
    "flake-compat": {
      "flake": false,
      "locked": {
        "lastModified": 1767039857,
        "narHash": "sha256-vNpUSpF5Nuw8xvDLj2KCwwksIbjua2LZCqhV1LNRDns=",
        "owner": "NixOS",
        "repo": "flake-compat",
        "rev": "5edf11c44bc78a0d334f6334cdaf7d60d732daab",
        "type": "github"
      },
      "original": {
        "owner": "NixOS",
        "repo": "flake-compat",
        "type": "github"
      }
    },
    "git-hooks": {
      "inputs": {
        "flake-compat": "flake-compat",
        "nixpkgs": [
          "nixpkgs"
        ]
      },
      "locked": {
        "lastModified": 1793686154,
        "narHash": "sha256-Zb/0L3soxrkfcrywpfp0J++0WFLB3tzh0Xtx9up+VNc=",
        "owner": "cachix",
        "repo": "git-hooks.nix",
        "rev": "204b6977e00caac19e2313015a598543ca7be150",
        "type": "github"
      },
      "original": {
        "owner": "cachix",
        "repo": "git-hooks.nix",
        "type": "github"
      }
    },
    "nixpkgs": {
      "inputs": {
        "nixpkgs-src": "nixpkgs-src"
      },
      "locked": {
        "lastModified": 1794836948,
        "narHash": "sha256-ofj/q3QY+ayuqmUkrplMypLuwatRkJCZB8dV8qJrgHE=",
        "owner": "cachix",
        "repo": "devenv-nixpkgs",
        "rev": "958ba64a6f8820ccb96a433a2e28bfd5f5e91fd7",
        "type": "github"
      },
      "original": {
        "owner": "cachix",
        "ref": "rolling",
        "repo": "devenv-nixpkgs",
        "type": "github"
      }
    },
    "nixpkgs-src": {
      "flake": false,
      "locked": {
        "lastModified": 1794644783,
        "narHash": "sha256-3GnIGIy15bMduoS9RnWqKTmsJLWThla42UFtm0S7+us=",
        "owner": "NixOS",
        "repo": "nixpkgs",
        "rev": "5d2b81a7a3be3e2f832879028e4d60abbf58e9a0",
        "type": "github"
      },
      "original": {
        "owner": "NixOS",
        "ref": "nixpkgs-unstable",
        "repo": "nixpkgs",
        "type": "github"
      }
    },
    "root": {
      "inputs": {
        "devenv": "devenv",
        "git-hooks": "git-hooks",
        "nixpkgs": "nixpkgs",
        "treefmt-nix": "treefmt-nix"
      }
    },
    "treefmt-nix": {
      "inputs": {
        "nixpkgs": [
          "nixpkgs"
        ]
      },
      "locked": {
        "lastModified": 1795173499,
        "narHash": "sha256-J8IYl3oEdctyvBgWr+/L01MY5Xm0TU4WXwZDccN5jjk=",
        "owner": "numtide",
        "repo": "treefmt-nix",
        "rev": "a0a97e31a897a3537eea5c49df4f8adaa83b3b37",
        "type": "github"
      },
      "original": {
        "owner": "numtide",
        "repo": "treefmt-nix",
        "type": "github"
      }
    }
  },
  "root": "root",
  "version": 7
}
````

## File: devenv.nix
````nix
{ config, pkgs, ... }:
{
  packages = [ pkgs.git ];

  git-hooks.hooks = {
    # Go
    golangci-lint.enable = true;

    # Markdown
    markdownlint = {
      enable = true;
      settings.configuration.MD013.code_blocks = false;
    };

    # Miscellaneous
    check-added-large-files.enable = true;
    check-merge-conflicts.enable = true;
    detect-private-keys.enable = true;
    end-of-file-fixer.enable = true;
    lychee.enable = true;
    treefmt.enable = true;
    trim-trailing-whitespace.enable = true;

    # Nix
    deadnix.enable = true;
    flake-checker.enable = true;
    nil.enable = true;
    statix.enable = true;

    flake-check = {
      enable = true;
      entry = ''nix flake check --all-systems "${config.git.root}"'';
      pass_filenames = false;
    };

    # YAML
    check-yaml.enable = true;
    yamllint.enable = true;
  };

  languages = {
    go.enable = true;
    jsonnet.enable = true;
    nix.enable = true;
  };

  treefmt = {
    enable = true;

    config.programs = {
      # Go
      gofmt.enable = true;

      # Jsonnet
      jsonnet-lint.enable = true;
      jsonnetfmt.enable = true;

      # Miscellaneous
      prettier.enable = true;

      # Nix
      nixfmt.enable = true;
    };
  };
}
````

## File: devenv.yaml
````yaml
# yaml-language-server: $schema=https://devenv.sh/devenv.schema.json
---
inputs:
  git-hooks:
    url: github:cachix/git-hooks.nix
    inputs:
      nixpkgs:
        follows: nixpkgs
  nixpkgs:
    url: github:cachix/devenv-nixpkgs/rolling
  treefmt-nix:
    url: github:numtide/treefmt-nix
    inputs:
      nixpkgs:
        follows: nixpkgs

reload: false
````

## File: flake.lock
````
{
  "nodes": {
    "flake-parts": {
      "inputs": {
        "nixpkgs-lib": "nixpkgs-lib"
      },
      "locked": {
        "lastModified": 1793576659,
        "narHash": "sha256-V1h85lUaJBQoHFrB2vpXZOE0Ju1MYSnIpsehoVZYlDo=",
        "owner": "hercules-ci",
        "repo": "flake-parts",
        "rev": "ea2630b7470978622c7689a1ff75d2b389175399",
        "type": "github"
      },
      "original": {
        "owner": "hercules-ci",
        "repo": "flake-parts",
        "type": "github"
      }
    },
    "import-tree": {
      "locked": {
        "lastModified": 1788467110,
        "narHash": "sha256-ljEMTXP/rH0tOvDzc9gzwww6KcHRPRnEHzd9lK48V7s=",
        "owner": "denful",
        "repo": "import-tree",
        "rev": "eb1b52eaecc57f7c136d07ae8a93e724dfecac46",
        "type": "github"
      },
      "original": {
        "owner": "denful",
        "repo": "import-tree",
        "type": "github"
      }
    },
    "nixpkgs": {
      "locked": {
        "lastModified": 1795234589,
        "narHash": "sha256-f/VVvxf5RsQgWVhUtefoca5ktVg0DA2bnkMOcmSnozo=",
        "owner": "NixOS",
        "repo": "nixpkgs",
        "rev": "2786a2a72088ecf32aea5b3ec52099e6a7cff78f",
        "type": "github"
      },
      "original": {
        "owner": "NixOS",
        "ref": "nixos-unstable",
        "repo": "nixpkgs",
        "type": "github"
      }
    },
    "nixpkgs-lib": {
      "locked": {
        "lastModified": 1793504054,
        "narHash": "sha256-ThkfL3D/FhCiZFc9+3BtxwuMmpuK+/bGtXCSo1+yVew=",
        "owner": "nix-community",
        "repo": "nixpkgs.lib",
        "rev": "7851ba61fd862b277cb6a9cef37394bc18bb94e4",
        "type": "github"
      },
      "original": {
        "owner": "nix-community",
        "repo": "nixpkgs.lib",
        "type": "github"
      }
    },
    "root": {
      "inputs": {
        "flake-parts": "flake-parts",
        "import-tree": "import-tree",
        "nixpkgs": "nixpkgs"
      }
    }
  },
  "root": "root",
  "version": 7
}
````

## File: flake.nix
````nix
{
  inputs = {
    flake-parts.url = "github:hercules-ci/flake-parts";
    import-tree.url = "github:denful/import-tree";
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";
  };

  outputs =
    inputs@{ flake-parts, import-tree, ... }:
    flake-parts.lib.mkFlake { inherit inputs; } {
      imports = [ (import-tree ./modules) ];

      perSystem = { self', ... }: {
        apps.default = self'.apps.compilerms;
        packages.default = self'.packages.compilerms;
      };

      systems = [
        "aarch64-darwin"
        "aarch64-linux"
        "x86_64-linux"
      ];
    };
}
````

## File: go.work
````
go 1.27.3

use (
	./modules/compilerms/_src
	./modules/shlite/_src
)
````

## File: go.work.sum
````
charm.land/glamour/v2 v2.0.2-0.20261015065741-010543cac1a0/go.mod h1:wqGcmrnBmbunm0/LszemUKpYwWxvPPBkEno7KusMy6s=
charm.land/lipgloss/v2 v2.0.6/go.mod h1:ipDDJNSGa1hlwDtSfW1s2/xR8Vdhbut4PXh2zEKZd0Q=
dario.cat/mergo v1.0.1/go.mod h1:uNxQE+84aUszobStD9th8a29P2fMDhsBdgRYvZOxGmk=
github.com/AlecAivazis/survey/v2 v2.3.7/go.mod h1:xUTIdE4KCOIjsBAE1JYsUPoCqYdZ1reCfTwbto0Fduo=
github.com/MakeNowJust/heredoc v1.0.0/go.mod h1:mG5amYoWBHf8vpLOuehzbGGw0EHxpZZ6lCpQ4fNJ8LE=
github.com/Masterminds/goutils v1.1.1/go.mod h1:8cTjp+g8YejhMuvIA5y2vz3BpJxksy863GQaJW2MFNU=
github.com/Masterminds/semver/v3 v3.3.0/go.mod h1:4V+yj/TJE1HU9XfppCwVMZq3I84lprf4nC11bSS5beM=
github.com/Masterminds/sprig/v3 v3.3.0/go.mod h1:Zy1iXRYNqNLUolqCpL4uhk6SHUMAOSCzdgBfDb35Lz0=
github.com/alecthomas/chroma/v2 v2.27.0/go.mod h1:NjJ3ciIgrqBNeIkWZ4e46nseoLDslxU1LmfCoL+wcY8=
github.com/aymanbagabas/go-osc52/v2 v2.0.1/go.mod h1:uYgXzlJ7ZpABp8OJ+exZzJJhRNQ2ASbcXHWsFqH8hp8=
github.com/aymerick/douceur v0.2.0/go.mod h1:wlT5vV2O3h55X9m7iVYN0TBM0NH/MmbLnd30/FjWUq4=
github.com/charmbracelet/colorprofile v0.4.3/go.mod h1:/zT4BhpD5aGFpqQQqw7a+VtHCzu+zrQtt1zhMt9mR4Q=
github.com/charmbracelet/ultraviolet v0.0.0-20260811164956-006e29f97886/go.mod h1:nAw0d9PhFp1qdzi2xhQU5YOu5sVpDIHWlaW2Uz/bCro=
github.com/charmbracelet/x/ansi v0.11.8/go.mod h1:ZNN+3mXny/516oTQPLMPIBeSINvNJJQ8uQXDgbeJxY0=
github.com/charmbracelet/x/cellbuf v0.0.15/go.mod h1:J1YVbR7MUuEGIFPCaaZ96KDl5NoS0DAWkskup+mOY+Q=
github.com/charmbracelet/x/exp/slice v0.0.0-20250327172914-2fdc97757edf/go.mod h1:B3UgsnsBZS/eX42BlaNiJkD1pPOUa+oF1IYC6Yd2CEU=
github.com/charmbracelet/x/term v0.2.2/go.mod h1:kF8CY5RddLWrsgVwpw4kAa6TESp6EB5y3uxGLeCqzAI=
github.com/charmbracelet/x/termios v0.1.1/go.mod h1:rB7fnv1TgOPOyyKRJ9o+AsTU/vK5WHJ2ivHeut/Pcwo=
github.com/charmbracelet/x/windows v0.2.2/go.mod h1:/8XtdKZzedat74NQFn0NGlGL4soHB0YQZrETF96h75k=
github.com/cli/browser v1.3.0/go.mod h1:HH8s+fOAxjhQoBUAsKuPCbqUuxZDhQ2/aD+SzsEfBTk=
github.com/cli/safeexec v1.0.1/go.mod h1:Z/D4tTN8Vs5gXYHDCbaM1S/anmEDnJb1iW0+EJ5zx3Q=
github.com/cli/shurcooL-graphql v0.0.4/go.mod h1:3waN4u02FiZivIV+p1y4d0Jo1jc6BViMA73C+sZo2fk=
github.com/clipperhouse/displaywidth v0.11.0/go.mod h1:bkrFNkf81G8HyVqmKGxsPufD3JhNl3dSqnGhOoSD/o0=
github.com/clipperhouse/uax29/v2 v2.7.0/go.mod h1:EFJ2TJMRUaplDxHKj1qAEhCtQPW2tJSwu5BF98AuoVM=
github.com/davecgh/go-spew v1.1.1/go.mod h1:J7Y8YcW2NihsgmVo/mv3lAwl/skON4iLHjSsI+c5H38=
github.com/dlclark/regexp2/v2 v2.2.1/go.mod h1:avUrQvPaLz2DrFNHJF0taWAFFX2C1GMSSoeiqFjcBmU=
github.com/fatih/color v1.18.0/go.mod h1:4FelSpRwEGDpQ12mAdzqdOukCy4u8WUtOY6lkT/6HfU=
github.com/google/shlex v0.0.0-20191202100458-e7afc7fbc510/go.mod h1:pupxD2MaaD3pAXIBCelhxNneeOaAeabZDe5s4K6zSpQ=
github.com/google/uuid v1.6.0/go.mod h1:TIyPZe4MgqvfeYDBFedMoGGpEw/LqOeaOT+nhxU+yHo=
github.com/gorilla/css v1.0.1/go.mod h1:BvnYkspnSzMmwRK+b8/xgNPLiIuNZr6vbZBTPQ2A3b0=
github.com/h2non/parth v0.0.0-20190131123155-b4df798d6542/go.mod h1:Ow0tF8D4Kplbc8s8sSb3V2oUCygFHVp8gC3Dn6U4MNI=
github.com/henvic/httpretty v0.2.0/go.mod h1:4LSlqxtJoYd+gt1lsqh9omUUziIVwoVsxdW15hZHTcI=
github.com/huandu/xstrings v1.5.0/go.mod h1:y5/lhBue+AyNmUVz9RLU9xbLR0o4KIIExikq4ovT0aE=
github.com/itchyny/gojq v0.12.19/go.mod h1:5galtVPDywX8SPSOrqjGxkBeDhSxEW1gSxoy7tn1iZY=
github.com/itchyny/timefmt-go v0.1.8/go.mod h1:5E46Q+zj7vbTgWY8o5YkMeYb4I6GeWLFnetPy5oBrAI=
github.com/kballard/go-shellquote v0.0.0-20180428030007-95032a82bc51/go.mod h1:CzGEWj7cYgsdH8dAjBGEr58BoE7ScuLd+fwFZ44+/x8=
github.com/leaanthony/go-ansi-parser v1.6.1/go.mod h1:+vva/2y4alzVmmIEpk9QDhA7vLC5zKDTRwfZGOp3IWU=
github.com/lucasb-eyer/go-colorful v1.4.1/go.mod h1:R4dSotOR9KMtayYi1e77YzuveK+i7ruzyGqttikkLy0=
github.com/mattn/go-colorable v0.1.13/go.mod h1:7S9/ev0klgBDR4GtXTXX8a3vIGJpMovkB8vQcUbaXHg=
github.com/mattn/go-isatty v0.0.20/go.mod h1:W+V8PltTTMOvKvAeJH7IuucS94S2C6jfK/D7dTCTo3Y=
github.com/mattn/go-runewidth v0.0.24/go.mod h1:XBkDxAl56ILZc9knddidhrOlY5R/pDhgLpndooCuJAs=
github.com/mgutz/ansi v0.0.0-20200706080929-d51e80ef957d/go.mod h1:01TrycV0kFyexm33Z7vhZRXopbI8J3TDReVlkTgMUxE=
github.com/microcosm-cc/bluemonday v1.0.27/go.mod h1:jFi9vgW+H7c3V0lb6nR74Ib/DIB5OBs92Dimizgw2cA=
github.com/mitchellh/copystructure v1.2.0/go.mod h1:qLl+cE2AmVv+CoeAwDPye/v+N2HKCj9FbZEVFJRxO9s=
github.com/mitchellh/reflectwalk v1.0.2/go.mod h1:mSTlrgnPZtwu0c4WaC2kGObEpuNDbx0jmZXqmk4esnw=
github.com/muesli/cancelreader v0.2.2/go.mod h1:3XuTXfFS2VjM+HTLZY9Ak0l6eUKfijIfMUZ4EgX0QYo=
github.com/muesli/reflow v0.3.0/go.mod h1:pbwTDkVPibjO2kyvBQRBxTWEEGDGq0FlB1BIKtnHY/8=
github.com/muesli/termenv v0.16.0/go.mod h1:ZRfOIKPFDYQoDFF4Olj7/QJbW60Ol/kL1pU3VfY/Cnk=
github.com/pmezard/go-difflib v1.0.0/go.mod h1:iKH77koFhYxTK1pcRnkKkqfTogsbg7gZNVY4sRDYZ/4=
github.com/rivo/uniseg v0.4.7/go.mod h1:FN3SvrM+Zdj16jyLfmOkMNblXMcoc8DfTHruCPUcx88=
github.com/shopspring/decimal v1.4.0/go.mod h1:gawqmDU56v4yIKSwfBSFip1HdCCXN8/+DMd9qYNcwME=
github.com/spf13/cast v1.7.0/go.mod h1:ancEpBxwJDODSW/UG4rDrAqiKolqNNh2DX3mk86cAdo=
github.com/thlib/go-timezone-local v0.0.9/go.mod h1:/Tnicc6m/lsJE0irFMA0LfIwTBo4QP7A8IfyIv4zZKI=
github.com/xo/terminfo v0.0.0-20220910002029-abceb7e1c41e/go.mod h1:RbqR21r5mrJuqunuUZ/Dhy/avygyECGrLceyNeo4LiM=
github.com/yuin/goldmark v1.8.5/go.mod h1:ip/1k0VRfGynBgxOz0yCqHrbZXhcjxyuS66Brc7iBKg=
github.com/yuin/goldmark-emoji v1.0.6/go.mod h1:ukxJDKFpdFb5x0a5HqbdlcKtebh086iJpI31LTKmWuA=
golang.org/x/mod v0.41.0/go.mod h1:Ek9pY8RKWXwsWvd3rQiHYtMqkjSUV+s1Rj7j4H5Ur6o=
golang.org/x/mod v0.42.0/go.mod h1:u5fzIrRInkL8MaO1cbRkUHT64v303YIT5KEqpNr7jRs=
golang.org/x/net v0.60.0/go.mod h1:2DA/G1UfVbCpQPeWTmMPGY7Cs2PkBkwu743bVX5PIVg=
golang.org/x/net v0.62.0/go.mod h1:WgDCOTH8iwtB66T4/GfI94AHo/hhdb7Hah9NDseQfiI=
golang.org/x/sync v0.24.0/go.mod h1:sUUOizhqBxiL6pEWpqNLUiaJn1ShEbZ6BBqskPbjZm0=
golang.org/x/term v0.47.0/go.mod h1:efAfAuG6RKABvg1ArGebRkvX6LXul14SM67o2e4mUCY=
golang.org/x/term v0.48.0/go.mod h1:BRDLHCZr2SUjIeBHHpRyQeC9xzSAVbzY2rvKgafnHf4=
golang.org/x/tools v0.51.0/go.mod h1:9eEncMayCV6zRMGhR5eZEC2iBx98qWcF1HZ9Z7wJOoA=
golang.org/x/tools v0.52.0/go.mod h1:ItcP5UNaVGG+Yc4eIYmaFLNJ4soEopkx5Y2d4lcEurs=
gopkg.in/check.v1 v1.0.0-20180628173108-788fd7840127/go.mod h1:Co6ibVJAznAaIkqp8huTwlJQCZ016jof/cbN4VW5Yz0=
gopkg.in/h2non/gock.v1 v1.1.2/go.mod h1:n7UGz/ckNChHiK05rDoiC4MYSunEC/lyaUm2WWaDva0=
gopkg.in/yaml.v3 v3.0.1/go.mod h1:K4uyk7z7BCEPqu6E+C64Yfv1cQ7kz7rIZviUmN+EgEM=
sigs.k8s.io/randfill v1.0.0/go.mod h1:XeLlZ/jmk4i1HRopwe7/aU3H5n1zNUcX6TM94b3QxOY=
````

## File: LICENSE
````
GNU AFFERO GENERAL PUBLIC LICENSE
                       Version 3, 19 November 2007

 Copyright (C) 2007 Free Software Foundation, Inc. <https://fsf.org/>
 Everyone is permitted to copy and distribute verbatim copies
 of this license document, but changing it is not allowed.

                            Preamble

  The GNU Affero General Public License is a free, copyleft license for
software and other kinds of works, specifically designed to ensure
cooperation with the community in the case of network server software.

  The licenses for most software and other practical works are designed
to take away your freedom to share and change the works.  By contrast,
our General Public Licenses are intended to guarantee your freedom to
share and change all versions of a program--to make sure it remains free
software for all its users.

  When we speak of free software, we are referring to freedom, not
price.  Our General Public Licenses are designed to make sure that you
have the freedom to distribute copies of free software (and charge for
them if you wish), that you receive source code or can get it if you
want it, that you can change the software or use pieces of it in new
free programs, and that you know you can do these things.

  Developers that use our General Public Licenses protect your rights
with two steps: (1) assert copyright on the software, and (2) offer
you this License which gives you legal permission to copy, distribute
and/or modify the software.

  A secondary benefit of defending all users' freedom is that
improvements made in alternate versions of the program, if they
receive widespread use, become available for other developers to
incorporate.  Many developers of free software are heartened and
encouraged by the resulting cooperation.  However, in the case of
software used on network servers, this result may fail to come about.
The GNU General Public License permits making a modified version and
letting the public access it on a server without ever releasing its
source code to the public.

  The GNU Affero General Public License is designed specifically to
ensure that, in such cases, the modified source code becomes available
to the community.  It requires the operator of a network server to
provide the source code of the modified version running there to the
users of that server.  Therefore, public use of a modified version, on
a publicly accessible server, gives the public access to the source
code of the modified version.

  An older license, called the Affero General Public License and
published by Affero, was designed to accomplish similar goals.  This is
a different license, not a version of the Affero GPL, but Affero has
released a new version of the Affero GPL which permits relicensing under
this license.

  The precise terms and conditions for copying, distribution and
modification follow.

                       TERMS AND CONDITIONS

  0. Definitions.

  "This License" refers to version 3 of the GNU Affero General Public License.

  "Copyright" also means copyright-like laws that apply to other kinds of
works, such as semiconductor masks.

  "The Program" refers to any copyrightable work licensed under this
License.  Each licensee is addressed as "you".  "Licensees" and
"recipients" may be individuals or organizations.

  To "modify" a work means to copy from or adapt all or part of the work
in a fashion requiring copyright permission, other than the making of an
exact copy.  The resulting work is called a "modified version" of the
earlier work or a work "based on" the earlier work.

  A "covered work" means either the unmodified Program or a work based
on the Program.

  To "propagate" a work means to do anything with it that, without
permission, would make you directly or secondarily liable for
infringement under applicable copyright law, except executing it on a
computer or modifying a private copy.  Propagation includes copying,
distribution (with or without modification), making available to the
public, and in some countries other activities as well.

  To "convey" a work means any kind of propagation that enables other
parties to make or receive copies.  Mere interaction with a user through
a computer network, with no transfer of a copy, is not conveying.

  An interactive user interface displays "Appropriate Legal Notices"
to the extent that it includes a convenient and prominently visible
feature that (1) displays an appropriate copyright notice, and (2)
tells the user that there is no warranty for the work (except to the
extent that warranties are provided), that licensees may convey the
work under this License, and how to view a copy of this License.  If
the interface presents a list of user commands or options, such as a
menu, a prominent item in the list meets this criterion.

  1. Source Code.

  The "source code" for a work means the preferred form of the work
for making modifications to it.  "Object code" means any non-source
form of a work.

  A "Standard Interface" means an interface that either is an official
standard defined by a recognized standards body, or, in the case of
interfaces specified for a particular programming language, one that
is widely used among developers working in that language.

  The "System Libraries" of an executable work include anything, other
than the work as a whole, that (a) is included in the normal form of
packaging a Major Component, but which is not part of that Major
Component, and (b) serves only to enable use of the work with that
Major Component, or to implement a Standard Interface for which an
implementation is available to the public in source code form.  A
"Major Component", in this context, means a major essential component
(kernel, window system, and so on) of the specific operating system
(if any) on which the executable work runs, or a compiler used to
produce the work, or an object code interpreter used to run it.

  The "Corresponding Source" for a work in object code form means all
the source code needed to generate, install, and (for an executable
work) run the object code and to modify the work, including scripts to
control those activities.  However, it does not include the work's
System Libraries, or general-purpose tools or generally available free
programs which are used unmodified in performing those activities but
which are not part of the work.  For example, Corresponding Source
includes interface definition files associated with source files for
the work, and the source code for shared libraries and dynamically
linked subprograms that the work is specifically designed to require,
such as by intimate data communication or control flow between those
subprograms and other parts of the work.

  The Corresponding Source need not include anything that users
can regenerate automatically from other parts of the Corresponding
Source.

  The Corresponding Source for a work in source code form is that
same work.

  2. Basic Permissions.

  All rights granted under this License are granted for the term of
copyright on the Program, and are irrevocable provided the stated
conditions are met.  This License explicitly affirms your unlimited
permission to run the unmodified Program.  The output from running a
covered work is covered by this License only if the output, given its
content, constitutes a covered work.  This License acknowledges your
rights of fair use or other equivalent, as provided by copyright law.

  You may make, run and propagate covered works that you do not
convey, without conditions so long as your license otherwise remains
in force.  You may convey covered works to others for the sole purpose
of having them make modifications exclusively for you, or provide you
with facilities for running those works, provided that you comply with
the terms of this License in conveying all material for which you do
not control copyright.  Those thus making or running the covered works
for you must do so exclusively on your behalf, under your direction
and control, on terms that prohibit them from making any copies of
your copyrighted material outside their relationship with you.

  Conveying under any other circumstances is permitted solely under
the conditions stated below.  Sublicensing is not allowed; section 10
makes it unnecessary.

  3. Protecting Users' Legal Rights From Anti-Circumvention Law.

  No covered work shall be deemed part of an effective technological
measure under any applicable law fulfilling obligations under article
11 of the WIPO copyright treaty adopted on 20 December 1996, or
similar laws prohibiting or restricting circumvention of such
measures.

  When you convey a covered work, you waive any legal power to forbid
circumvention of technological measures to the extent such circumvention
is effected by exercising rights under this License with respect to
the covered work, and you disclaim any intention to limit operation or
modification of the work as a means of enforcing, against the work's
users, your or third parties' legal rights to forbid circumvention of
technological measures.

  4. Conveying Verbatim Copies.

  You may convey verbatim copies of the Program's source code as you
receive it, in any medium, provided that you conspicuously and
appropriately publish on each copy an appropriate copyright notice;
keep intact all notices stating that this License and any
non-permissive terms added in accord with section 7 apply to the code;
keep intact all notices of the absence of any warranty; and give all
recipients a copy of this License along with the Program.

  You may charge any price or no price for each copy that you convey,
and you may offer support or warranty protection for a fee.

  5. Conveying Modified Source Versions.

  You may convey a work based on the Program, or the modifications to
produce it from the Program, in the form of source code under the
terms of section 4, provided that you also meet all of these conditions:

    a) The work must carry prominent notices stating that you modified
    it, and giving a relevant date.

    b) The work must carry prominent notices stating that it is
    released under this License and any conditions added under section
    7.  This requirement modifies the requirement in section 4 to
    "keep intact all notices".

    c) You must license the entire work, as a whole, under this
    License to anyone who comes into possession of a copy.  This
    License will therefore apply, along with any applicable section 7
    additional terms, to the whole of the work, and all its parts,
    regardless of how they are packaged.  This License gives no
    permission to license the work in any other way, but it does not
    invalidate such permission if you have separately received it.

    d) If the work has interactive user interfaces, each must display
    Appropriate Legal Notices; however, if the Program has interactive
    interfaces that do not display Appropriate Legal Notices, your
    work need not make them do so.

  A compilation of a covered work with other separate and independent
works, which are not by their nature extensions of the covered work,
and which are not combined with it such as to form a larger program,
in or on a volume of a storage or distribution medium, is called an
"aggregate" if the compilation and its resulting copyright are not
used to limit the access or legal rights of the compilation's users
beyond what the individual works permit.  Inclusion of a covered work
in an aggregate does not cause this License to apply to the other
parts of the aggregate.

  6. Conveying Non-Source Forms.

  You may convey a covered work in object code form under the terms
of sections 4 and 5, provided that you also convey the
machine-readable Corresponding Source under the terms of this License,
in one of these ways:

    a) Convey the object code in, or embodied in, a physical product
    (including a physical distribution medium), accompanied by the
    Corresponding Source fixed on a durable physical medium
    customarily used for software interchange.

    b) Convey the object code in, or embodied in, a physical product
    (including a physical distribution medium), accompanied by a
    written offer, valid for at least three years and valid for as
    long as you offer spare parts or customer support for that product
    model, to give anyone who possesses the object code either (1) a
    copy of the Corresponding Source for all the software in the
    product that is covered by this License, on a durable physical
    medium customarily used for software interchange, for a price no
    more than your reasonable cost of physically performing this
    conveying of source, or (2) access to copy the
    Corresponding Source from a network server at no charge.

    c) Convey individual copies of the object code with a copy of the
    written offer to provide the Corresponding Source.  This
    alternative is allowed only occasionally and noncommercially, and
    only if you received the object code with such an offer, in accord
    with subsection 6b.

    d) Convey the object code by offering access from a designated
    place (gratis or for a charge), and offer equivalent access to the
    Corresponding Source in the same way through the same place at no
    further charge.  You need not require recipients to copy the
    Corresponding Source along with the object code.  If the place to
    copy the object code is a network server, the Corresponding Source
    may be on a different server (operated by you or a third party)
    that supports equivalent copying facilities, provided you maintain
    clear directions next to the object code saying where to find the
    Corresponding Source.  Regardless of what server hosts the
    Corresponding Source, you remain obligated to ensure that it is
    available for as long as needed to satisfy these requirements.

    e) Convey the object code using peer-to-peer transmission, provided
    you inform other peers where the object code and Corresponding
    Source of the work are being offered to the general public at no
    charge under subsection 6d.

  A separable portion of the object code, whose source code is excluded
from the Corresponding Source as a System Library, need not be
included in conveying the object code work.

  A "User Product" is either (1) a "consumer product", which means any
tangible personal property which is normally used for personal, family,
or household purposes, or (2) anything designed or sold for incorporation
into a dwelling.  In determining whether a product is a consumer product,
doubtful cases shall be resolved in favor of coverage.  For a particular
product received by a particular user, "normally used" refers to a
typical or common use of that class of product, regardless of the status
of the particular user or of the way in which the particular user
actually uses, or expects or is expected to use, the product.  A product
is a consumer product regardless of whether the product has substantial
commercial, industrial or non-consumer uses, unless such uses represent
the only significant mode of use of the product.

  "Installation Information" for a User Product means any methods,
procedures, authorization keys, or other information required to install
and execute modified versions of a covered work in that User Product from
a modified version of its Corresponding Source.  The information must
suffice to ensure that the continued functioning of the modified object
code is in no case prevented or interfered with solely because
modification has been made.

  If you convey an object code work under this section in, or with, or
specifically for use in, a User Product, and the conveying occurs as
part of a transaction in which the right of possession and use of the
User Product is transferred to the recipient in perpetuity or for a
fixed term (regardless of how the transaction is characterized), the
Corresponding Source conveyed under this section must be accompanied
by the Installation Information.  But this requirement does not apply
if neither you nor any third party retains the ability to install
modified object code on the User Product (for example, the work has
been installed in ROM).

  The requirement to provide Installation Information does not include a
requirement to continue to provide support service, warranty, or updates
for a work that has been modified or installed by the recipient, or for
the User Product in which it has been modified or installed.  Access to a
network may be denied when the modification itself materially and
adversely affects the operation of the network or violates the rules and
protocols for communication across the network.

  Corresponding Source conveyed, and Installation Information provided,
in accord with this section must be in a format that is publicly
documented (and with an implementation available to the public in
source code form), and must require no special password or key for
unpacking, reading or copying.

  7. Additional Terms.

  "Additional permissions" are terms that supplement the terms of this
License by making exceptions from one or more of its conditions.
Additional permissions that are applicable to the entire Program shall
be treated as though they were included in this License, to the extent
that they are valid under applicable law.  If additional permissions
apply only to part of the Program, that part may be used separately
under those permissions, but the entire Program remains governed by
this License without regard to the additional permissions.

  When you convey a copy of a covered work, you may at your option
remove any additional permissions from that copy, or from any part of
it.  (Additional permissions may be written to require their own
removal in certain cases when you modify the work.)  You may place
additional permissions on material, added by you to a covered work,
for which you have or can give appropriate copyright permission.

  Notwithstanding any other provision of this License, for material you
add to a covered work, you may (if authorized by the copyright holders of
that material) supplement the terms of this License with terms:

    a) Disclaiming warranty or limiting liability differently from the
    terms of sections 15 and 16 of this License; or

    b) Requiring preservation of specified reasonable legal notices or
    author attributions in that material or in the Appropriate Legal
    Notices displayed by works containing it; or

    c) Prohibiting misrepresentation of the origin of that material, or
    requiring that modified versions of such material be marked in
    reasonable ways as different from the original version; or

    d) Limiting the use for publicity purposes of names of licensors or
    authors of the material; or

    e) Declining to grant rights under trademark law for use of some
    trade names, trademarks, or service marks; or

    f) Requiring indemnification of licensors and authors of that
    material by anyone who conveys the material (or modified versions of
    it) with contractual assumptions of liability to the recipient, for
    any liability that these contractual assumptions directly impose on
    those licensors and authors.

  All other non-permissive additional terms are considered "further
restrictions" within the meaning of section 10.  If the Program as you
received it, or any part of it, contains a notice stating that it is
governed by this License along with a term that is a further
restriction, you may remove that term.  If a license document contains
a further restriction but permits relicensing or conveying under this
License, you may add to a covered work material governed by the terms
of that license document, provided that the further restriction does
not survive such relicensing or conveying.

  If you add terms to a covered work in accord with this section, you
must place, in the relevant source files, a statement of the
additional terms that apply to those files, or a notice indicating
where to find the applicable terms.

  Additional terms, permissive or non-permissive, may be stated in the
form of a separately written license, or stated as exceptions;
the above requirements apply either way.

  8. Termination.

  You may not propagate or modify a covered work except as expressly
provided under this License.  Any attempt otherwise to propagate or
modify it is void, and will automatically terminate your rights under
this License (including any patent licenses granted under the third
paragraph of section 11).

  However, if you cease all violation of this License, then your
license from a particular copyright holder is reinstated (a)
provisionally, unless and until the copyright holder explicitly and
finally terminates your license, and (b) permanently, if the copyright
holder fails to notify you of the violation by some reasonable means
prior to 60 days after the cessation.

  Moreover, your license from a particular copyright holder is
reinstated permanently if the copyright holder notifies you of the
violation by some reasonable means, this is the first time you have
received notice of violation of this License (for any work) from that
copyright holder, and you cure the violation prior to 30 days after
your receipt of the notice.

  Termination of your rights under this section does not terminate the
licenses of parties who have received copies or rights from you under
this License.  If your rights have been terminated and not permanently
reinstated, you do not qualify to receive new licenses for the same
material under section 10.

  9. Acceptance Not Required for Having Copies.

  You are not required to accept this License in order to receive or
run a copy of the Program.  Ancillary propagation of a covered work
occurring solely as a consequence of using peer-to-peer transmission
to receive a copy likewise does not require acceptance.  However,
nothing other than this License grants you permission to propagate or
modify any covered work.  These actions infringe copyright if you do
not accept this License.  Therefore, by modifying or propagating a
covered work, you indicate your acceptance of this License to do so.

  10. Automatic Licensing of Downstream Recipients.

  Each time you convey a covered work, the recipient automatically
receives a license from the original licensors, to run, modify and
propagate that work, subject to this License.  You are not responsible
for enforcing compliance by third parties with this License.

  An "entity transaction" is a transaction transferring control of an
organization, or substantially all assets of one, or subdividing an
organization, or merging organizations.  If propagation of a covered
work results from an entity transaction, each party to that
transaction who receives a copy of the work also receives whatever
licenses to the work the party's predecessor in interest had or could
give under the previous paragraph, plus a right to possession of the
Corresponding Source of the work from the predecessor in interest, if
the predecessor has it or can get it with reasonable efforts.

  You may not impose any further restrictions on the exercise of the
rights granted or affirmed under this License.  For example, you may
not impose a license fee, royalty, or other charge for exercise of
rights granted under this License, and you may not initiate litigation
(including a cross-claim or counterclaim in a lawsuit) alleging that
any patent claim is infringed by making, using, selling, offering for
sale, or importing the Program or any portion of it.

  11. Patents.

  A "contributor" is a copyright holder who authorizes use under this
License of the Program or a work on which the Program is based.  The
work thus licensed is called the contributor's "contributor version".

  A contributor's "essential patent claims" are all patent claims
owned or controlled by the contributor, whether already acquired or
hereafter acquired, that would be infringed by some manner, permitted
by this License, of making, using, or selling its contributor version,
but do not include claims that would be infringed only as a
consequence of further modification of the contributor version.  For
purposes of this definition, "control" includes the right to grant
patent sublicenses in a manner consistent with the requirements of
this License.

  Each contributor grants you a non-exclusive, worldwide, royalty-free
patent license under the contributor's essential patent claims, to
make, use, sell, offer for sale, import and otherwise run, modify and
propagate the contents of its contributor version.

  In the following three paragraphs, a "patent license" is any express
agreement or commitment, however denominated, not to enforce a patent
(such as an express permission to practice a patent or covenant not to
sue for patent infringement).  To "grant" such a patent license to a
party means to make such an agreement or commitment not to enforce a
patent against the party.

  If you convey a covered work, knowingly relying on a patent license,
and the Corresponding Source of the work is not available for anyone
to copy, free of charge and under the terms of this License, through a
publicly available network server or other readily accessible means,
then you must either (1) cause the Corresponding Source to be so
available, or (2) arrange to deprive yourself of the benefit of the
patent license for this particular work, or (3) arrange, in a manner
consistent with the requirements of this License, to extend the patent
license to downstream recipients.  "Knowingly relying" means you have
actual knowledge that, but for the patent license, your conveying the
covered work in a country, or your recipient's use of the covered work
in a country, would infringe one or more identifiable patents in that
country that you have reason to believe are valid.

  If, pursuant to or in connection with a single transaction or
arrangement, you convey, or propagate by procuring conveyance of, a
covered work, and grant a patent license to some of the parties
receiving the covered work authorizing them to use, propagate, modify
or convey a specific copy of the covered work, then the patent license
you grant is automatically extended to all recipients of the covered
work and works based on it.

  A patent license is "discriminatory" if it does not include within
the scope of its coverage, prohibits the exercise of, or is
conditioned on the non-exercise of one or more of the rights that are
specifically granted under this License.  You may not convey a covered
work if you are a party to an arrangement with a third party that is
in the business of distributing software, under which you make payment
to the third party based on the extent of your activity of conveying
the work, and under which the third party grants, to any of the
parties who would receive the covered work from you, a discriminatory
patent license (a) in connection with copies of the covered work
conveyed by you (or copies made from those copies), or (b) primarily
for and in connection with specific products or compilations that
contain the covered work, unless you entered into that arrangement,
or that patent license was granted, prior to 28 March 2007.

  Nothing in this License shall be construed as excluding or limiting
any implied license or other defenses to infringement that may
otherwise be available to you under applicable patent law.

  12. No Surrender of Others' Freedom.

  If conditions are imposed on you (whether by court order, agreement or
otherwise) that contradict the conditions of this License, they do not
excuse you from the conditions of this License.  If you cannot convey a
covered work so as to satisfy simultaneously your obligations under this
License and any other pertinent obligations, then as a consequence you may
not convey it at all.  For example, if you agree to terms that obligate you
to collect a royalty for further conveying from those to whom you convey
the Program, the only way you could satisfy both those terms and this
License would be to refrain entirely from conveying the Program.

  13. Remote Network Interaction; Use with the GNU General Public License.

  Notwithstanding any other provision of this License, if you modify the
Program, your modified version must prominently offer all users
interacting with it remotely through a computer network (if your version
supports such interaction) an opportunity to receive the Corresponding
Source of your version by providing access to the Corresponding Source
from a network server at no charge, through some standard or customary
means of facilitating copying of software.  This Corresponding Source
shall include the Corresponding Source for any work covered by version 3
of the GNU General Public License that is incorporated pursuant to the
following paragraph.

  Notwithstanding any other provision of this License, you have
permission to link or combine any covered work with a work licensed
under version 3 of the GNU General Public License into a single
combined work, and to convey the resulting work.  The terms of this
License will continue to apply to the part which is the covered work,
but the work with which it is combined will remain governed by version
3 of the GNU General Public License.

  14. Revised Versions of this License.

  The Free Software Foundation may publish revised and/or new versions of
the GNU Affero General Public License from time to time.  Such new versions
will be similar in spirit to the present version, but may differ in detail to
address new problems or concerns.

  Each version is given a distinguishing version number.  If the
Program specifies that a certain numbered version of the GNU Affero General
Public License "or any later version" applies to it, you have the
option of following the terms and conditions either of that numbered
version or of any later version published by the Free Software
Foundation.  If the Program does not specify a version number of the
GNU Affero General Public License, you may choose any version ever published
by the Free Software Foundation.

  If the Program specifies that a proxy can decide which future
versions of the GNU Affero General Public License can be used, that proxy's
public statement of acceptance of a version permanently authorizes you
to choose that version for the Program.

  Later license versions may give you additional or different
permissions.  However, no additional obligations are imposed on any
author or copyright holder as a result of your choosing to follow a
later version.

  15. Disclaimer of Warranty.

  THERE IS NO WARRANTY FOR THE PROGRAM, TO THE EXTENT PERMITTED BY
APPLICABLE LAW.  EXCEPT WHEN OTHERWISE STATED IN WRITING THE COPYRIGHT
HOLDERS AND/OR OTHER PARTIES PROVIDE THE PROGRAM "AS IS" WITHOUT WARRANTY
OF ANY KIND, EITHER EXPRESSED OR IMPLIED, INCLUDING, BUT NOT LIMITED TO,
THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR
PURPOSE.  THE ENTIRE RISK AS TO THE QUALITY AND PERFORMANCE OF THE PROGRAM
IS WITH YOU.  SHOULD THE PROGRAM PROVE DEFECTIVE, YOU ASSUME THE COST OF
ALL NECESSARY SERVICING, REPAIR OR CORRECTION.

  16. Limitation of Liability.

  IN NO EVENT UNLESS REQUIRED BY APPLICABLE LAW OR AGREED TO IN WRITING
WILL ANY COPYRIGHT HOLDER, OR ANY OTHER PARTY WHO MODIFIES AND/OR CONVEYS
THE PROGRAM AS PERMITTED ABOVE, BE LIABLE TO YOU FOR DAMAGES, INCLUDING ANY
GENERAL, SPECIAL, INCIDENTAL OR CONSEQUENTIAL DAMAGES ARISING OUT OF THE
USE OR INABILITY TO USE THE PROGRAM (INCLUDING BUT NOT LIMITED TO LOSS OF
DATA OR DATA BEING RENDERED INACCURATE OR LOSSES SUSTAINED BY YOU OR THIRD
PARTIES OR A FAILURE OF THE PROGRAM TO OPERATE WITH ANY OTHER PROGRAMS),
EVEN IF SUCH HOLDER OR OTHER PARTY HAS BEEN ADVISED OF THE POSSIBILITY OF
SUCH DAMAGES.

  17. Interpretation of Sections 15 and 16.

  If the disclaimer of warranty and limitation of liability provided
above cannot be given local legal effect according to their terms,
reviewing courts shall apply local law that most closely approximates
an absolute waiver of all civil liability in connection with the
Program, unless a warranty or assumption of liability accompanies a
copy of the Program in return for a fee.

                     END OF TERMS AND CONDITIONS

            How to Apply These Terms to Your New Programs

  If you develop a new program, and you want it to be of the greatest
possible use to the public, the best way to achieve this is to make it
free software which everyone can redistribute and change under these terms.

  To do so, attach the following notices to the program.  It is safest
to attach them to the start of each source file to most effectively
state the exclusion of warranty; and each file should have at least
the "copyright" line and a pointer to where the full notice is found.

    <one line to give the program's name and a brief idea of what it does.>
    Copyright (C) <year>  <name of author>

    This program is free software: you can redistribute it and/or modify
    it under the terms of the GNU Affero General Public License as published by
    the Free Software Foundation, either version 3 of the License, or
    (at your option) any later version.

    This program is distributed in the hope that it will be useful,
    but WITHOUT ANY WARRANTY; without even the implied warranty of
    MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
    GNU Affero General Public License for more details.

    You should have received a copy of the GNU Affero General Public License
    along with this program.  If not, see <https://www.gnu.org/licenses/>.

Also add information on how to contact you by electronic and paper mail.

  If your software can interact with users remotely through a computer
network, you should also make sure that it provides a way for users to
get its source.  For example, if your program is a web application, its
interface could display a "Source" link that leads users to an archive
of the code.  There are many ways you could offer source, and different
solutions will be better for different programs; see section 13 for the
specific requirements.

  You should also get your employer (if you work as a programmer) or school,
if any, to sign a "copyright disclaimer" for the program, if necessary.
For more information on this, and how to apply and follow the GNU AGPL, see
<https://www.gnu.org/licenses/>.
````

## File: README.md
````markdown
# compilerms

## NAME

compilerms - a compiler microservice

## SYNOPSIS

```shell
nix run github:andrieee44/compilerms -- <CONFIG_FILE>
```

```shell
compilerms <CONFIG_FILE>
```

### GET /

`GET /` returns the available programming languages, their respective toolchain
versions, and the list of allowed files for each language.

```go
GET / -> struct {
  info map[string]struct{
    toolchain    map[string]string
    allowedFiles []string
  }
}
```

### GET /{language}/allowedFiles

`GET /{language}/allowedFiles` returns the list of allowed files for the
specified programming language.

```go
GET /{language}/allowedFiles -> []string
```

### POST /{language}

`POST /{language}` executes code written in the specified programming language
using the provided source files and input. Returns the execution status,
output, generated name, and toolchain versions.

```go
POST /{language} :: struct {
  files map[string]string;
  input string;
} -> struct {
  toolchain map[string]string
  name      string
  output    string
  status    int
}
```

## DESCRIPTION

compilerms is a compiler microservice that supports both batch and live modes.
It is configured through a [Jsonnet](https://jsonnet.org/) file, chosen because
it allows configuration to be programmed, which is not possible with formats
such as TOML, YAML, or plain JSON. Batch requests use the POST endpoint, live
requests use the GET endpoint, and a GET request to the root path returns the
available languages and their versions.

As a best practice, sandboxing tools such as
[bubblewrap](https://github.com/containers/bubblewrap),
[systemd-run](https://www.freedesktop.org/software/systemd/man/latest/systemd-run.html),
and [ulimit](https://man7.org/linux/man-pages/man3/ulimit.3.html) should be
used. [shlite](./modules/shlite/README.md) is provided so that glob patterns,
such as those passed as arguments to gcc, can be expanded without a full shell.
It also clears all environment variables except those explicitly permitted.

compilerms provides a temporary directory that is generated on the fly. You
can access it by templating your arguments with `{{ COMPILERMS_RUNDIR }}`,
which is meant for storing compiled programs, artifacts, and other files, and
`{{ COMPILERMS_RODIR }}`, which is populated by compilerms to contain the files
passed by the client. Both directories are backed by the same temporary
directory and are named `{tmpDir}/rundir` and `{tmpDir}/rodir` respectively.

On startup, compilerms runs a mandatory test suite. Because the locations of
files and executables differ between Linux distributions, this prevents errors
that would otherwise result from copying a configuration verbatim. See
[EXAMPLES](#examples) for more details.

The supported configuration options are defined in
[config.go](./modules/compilerms/_src/config.go).

## EXAMPLES

Examples of how to call each endpoint can be found in
[test.go](./modules/compilerms/_src/test.go).

A concrete example that uses systemd-run and shlite for sandboxing is provided
in the [configuration directory](./modules/compilerms/_src/config), which
currently supports only gcc and bash. Within that directory,
[compilerms.libsonnet](./modules/compilerms/_src/config/compilerms.libsonnet)
is a helper library that generates the debug and production arguments,
wrapping each command in systemd-run, strace, and shlite.

`shlite` is a custom program, documented in its
[README.md](./modules/shlite/README.md), that performs shell-style globbing and
removes environment variables.

```shell
nix run github:andrieee44/compilerms -- /path/to/config.jsonnet
```

```shell
compilerms /path/to/config.jsonnet
```

## REPORTING BUGS

Open a GitHub issue at
[github.com/andrieee44/compilerms](https://github.com/andrieee44/compilerms/issues).

## COPYRIGHT

See [`LICENSE`](./LICENSE). Uses
[AGPLv3 or later](https://www.gnu.org/licenses/agpl-3.0.html).

## SEE ALSO

- [GCC](https://gcc.gnu.org/)
- [GitHub repository](https://github.com/andrieee44/compilerms)
- [Go](https://go.dev/)
- [Jsonnet](https://jsonnet.org/)
- [Nix flakes](https://wiki.nixos.org/wiki/Flakes)
- [Nix](https://nixos.org/)
- [WebSocket](https://datatracker.ietf.org/doc/html/rfc6455)
- [bash](https://www.gnu.org/software/bash/)
- [bubblewrap](https://github.com/containers/bubblewrap)
- [shlite](./modules/shlite/README.md)
- [strace](https://strace.io/)
- [systemd-run](https://www.freedesktop.org/software/systemd/man/latest/systemd-run.html)
````
