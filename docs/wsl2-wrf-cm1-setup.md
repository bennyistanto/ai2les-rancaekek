# Install the WRF Model in WSL2

This section will explain on how to install the Weather Research and Forecasting ([WRF](https://www.mmm.ucar.edu/models/wrf)) Model inside Windows Subsystem for Linux (WSL) 2. This step-by-step guide was tested using Windows 11 with WSL2 - Debian 12 (Bookworm) enabled running on ThinkStation P720, and updated with compatibility notes for Debian 13 (Trixie), GCC 12–14+, and WRF v4.4–v4.6+.

--<br>
Benny Istanto, Climate Geographer<br>
GOST/DECSC/DECDG, The World Bank<br>

## Index
* [1. Working Directory & WSL2 Pre-Flight Setup](#1-working-directory--wsl2-pre-flight-setup)
* [2. Software Requirement](#2-software-requirement)
* [3. Building Libraries](#3-building-libraries)
* [4. Library Compatibility Test](#4-library-compatibility-test)
* [5. Building WRF](#5-building-wrf)
* [6. Building WPS](#6-building-wps)
* [7. Static Geography Data](#7-static-geography-data)
* [8. Real-time Data & Historical Inputs](#8-real-time-data--historical-inputs)
* [References](#references)

---

## 1. Working Directory & WSL2 Pre-Flight Setup

When you start the WSL, you will be in the user's home directory: `/home/<username>/`. If you are not sure, to jump from any directory back to home from within a WSL command, you can use the command: `cd ~`

For this tutorial, I am working on this folder: `/home/bennyistanto/`.

> **Important WSL2 Performance Rule (Linux `ext4` vs. Windows `/mnt/c/`):**  
> Always keep your `Build_WRF` source code, compiled libraries, and active WRF run directories inside the native Linux filesystem (`/home/<username>/...`), **never** inside `/mnt/c/...`. WSL2 accesses Windows drives over a virtual 9P network bridge, which makes Fortran compilation and large NetCDF (`wrfout`) file I/O **10–20× slower** and can occasionally cause symbolic-link or permission errors during `./configure` and `./compile`. You can always copy finished plots or final NetCDF outputs to `/mnt/c/...` after a run finishes.

### 1.1. Allocate Adequate RAM and CPU Cores in `.wslconfig` (Recommended)

By default, Windows 11 caps WSL2 at **50% of your total system RAM** and may limit swap size, which can cause high-resolution WRF compiles or nested runs to be killed with an Out-Of-Memory (`Killed` / signal 9) error.

On the **Windows** side, create or edit `C:\Users\<YourWindowsUsername>\.wslconfig` (for example, on a 64 GB / 16-core workstation):

```ini
[wsl2]
memory=48GB
processors=14
swap=16GB
localhostForwarding=true
```

Adjust `memory` and `processors` to match your machine (leave ~20–25% of RAM and 1–2 cores for Windows). After saving `.wslconfig`, restart WSL2 from Windows PowerShell so the new limits take effect:

```powershell
wsl --shutdown
```

### 1.2. Know Which Shell You Are Using (`bash` vs. `zsh`)

A fresh Debian WSL2 installation uses **`bash`** by default, whose startup configuration file is `~/.bashrc`. If you have installed **Zsh** (e.g., Oh My Zsh), your startup file is `~/.zshrc`. To check which shell is currently active, run:

```bash
echo $SHELL
```

Throughout this guide, replace `~/.zshrc` with `~/.bashrc` if your shell is `/bin/bash`.

### 1.3. Create Directories and Update Debian Packages

In the user's home directory, create a new, clean directory called `Build_WRF`, and another one called `TESTS`:

```bash
cd ~
mkdir -p Build_WRF
mkdir -p TESTS
```

Make sure you update the packages in WSL by executing below:

```bash
sudo apt-get update
sudo apt-get install -y build-essential
sudo apt-get upgrade -y
```

---

## 2. Software Requirement

Before you can use your personal computer to compile WRF, it is necessary to ensure that all necessary programs and compilers are installed and that their functionality and compatibility have been confirmed through testing.

### 2.1. Compiler

Before anything else, it is crucial to have `gfortran`, `gcc`, `g++`, and `cpp` compilers on your system. To check if they are present, enter the following command:

```bash
which gfortran cpp gcc g++
```

If they are installed, you will receive information about the location of each compiler.

If not, you need to install them before continuing with the rest:

```bash
sudo apt-get install -y gfortran cpp gcc g++
```

It is recommended to use a Fortran compiler that complies with the Fortran 2003 standard (version 4.6 or higher). To determine the versions of `gcc` and `gfortran` installed, enter the following commands:

```bash
gcc --version
gfortran --version
```

> **Why checking your GCC/GFortran version matters:**  
> * **GCC 10+ (including Debian 12's GCC 12 and Debian 13's GCC 14):** `gfortran` treats certain legacy Fortran argument type mismatches (common in older MPI/WRF routines) as hard errors unless `-fallow-argument-mismatch` is passed.  
> * **GCC 14+ (Debian 13 Trixie):** `gcc` treats implicit C function declarations as hard errors, which affects legacy library tarballs such as `jasper-1.900.1` and `libpng-1.2.50`. I handle both flags explicitly in Section 3 below.

Besides the compilers needed to create the WRF executables, the WRF build process uses scripts as the primary interface for users. For the WRF scripting system to function properly, it is essential to have the following installed: `csh`, `perl`, and `sh`.

To check if they are present, enter the following command:

```bash
which csh perl sh
```

For `sh`, it's usually part of the default shell and should already be available. If it's somehow missing or you encounter problems, it might be indicative of a larger issue with your shell environment.

If `csh` or `perl` are not installed, install them before continuing:

```bash
sudo apt-get install -y csh perl
```

This command will install both `csh` and `perl` at the same time, making the process more efficient. The `-y` flag automatically answers "yes" to any prompts during the installation process, ensuring that the installation proceeds without requiring interactive input.

### 2.2. Compiler Test

There are some straightforward tests that can be performed to ensure that the Fortran compiler has been properly constructed and is compatible with the C compiler.

* Navigate to `TESTS` directory:

  ```bash
  cd ~/TESTS
  ```

* Download and extract the test file:

  ```bash
  wget https://www2.mmm.ucar.edu/wrf/OnLineTutorial/compile_tutorial/tar_files/Fortran_C_tests.tar
  tar -xf Fortran_C_tests.tar
  ```

* Download file [`fortran-c-test.sh`](https://gist.github.com/bennyistanto/fb5dcfb1f9d9b3b8745e199523368a62#file-fortran-c-test-sh), put it inside the `TESTS` directory, and execute it:

  ```bash
  bash fortran-c-test.sh
  ```

  There should be seven tests that all display a `SUCCESS` message. If so, then everything is in good shape and you can proceed to building the required libraries.

* Or you can execute the tests one-by-one:

  Test #1: Fixed Format Fortran Test
  ```bash
  gfortran TEST_1_fortran_only_fixed.f
  ./a.out
  ```

  Test #2: Free Format Fortran
  ```bash
  gfortran TEST_2_fortran_only_free.f90
  ./a.out
  ```

  Test #3: C (`TEST_3_c_only.c`)
  ```bash
  gcc TEST_3_c_only.c
  ./a.out
  ```

  Test #4: Fortran Calling a C Function
  ```bash
  gcc -c -m64 TEST_4_fortran+c_c.c
  gfortran -c -m64 TEST_4_fortran+c_f.f90
  gfortran -m64 TEST_4_fortran+c_f.o TEST_4_fortran+c_c.o
  ./a.out
  ```

  Test #5: `csh`
  ```bash
  ./TEST_csh.csh
  ```

  Test #6: `perl`
  ```bash
  ./TEST_perl.pl
  ```

  Test #7: `sh`
  ```bash
  ./TEST_sh.sh
  ```

  The following should print out to the screen for each test:

  Test 1:
  ```text
  SUCCESS test 1 fortran only fixed format
  ```

  Test 2:
  ```text
  Assume Fortran 2003: has FLUSH, ALLOCATABLE, derived type, and ISO C Binding
  SUCCESS test 2 fortran only free format
  ```

  Test 3:
  ```text
  SUCCESS test 3 c only
  ```

  Test 4:
  ```text
  C function called by Fortran
  Values are xx = 2.00 and ii = 1
  SUCCESS test 4 fortran calling c
  ```

  Test 5:
  ```text
  SUCCESS csh test
  ```

  Test 6:
  ```text
  SUCCESS perl test
  ```

  Test 7:
  ```text
  SUCCESS sh test
  ```

* After passing the tests, go back to your home directory:

  ```bash
  cd ~
  ```

### 2.3. Other Required System Packages

Beyond the core compilers, several Debian build tools and system headers prevent subtle compile failures during MPICH, NetCDF, WRF, and WPS builds:

* `m4`: Macro processor required by the WRF Registry and NetCDF build scripts.
* `flex` and `bison`: Lexical analyzer and parser generators used by WRF/WPS build tools.
* `libtirpc-dev`: Provides `rpc/types.h` (removed from modern `glibc` on Debian 12/13). Installing this eliminates WRF's *"The moving nest option is not available due to missing rpc/types.h"* warning if you ever use moving or vortex-following nests.
* `libcurl4-openssl-dev` and `libxml2-dev`: Required by modern `netcdf-c` features (including NCZarr / OPeNDAP if enabled).
* `libjson-c-dev` and `valgrind`: Helpful for MPICH checks and debugging.
* `git`, `wget`, `curl`, `nano`, `pkg-config`, `time`, `libtool`: Standard utilities used throughout the build and runtime logging.

Update your package list and install all of them in one step:

```bash
sudo apt-get update
sudo apt-get install -y m4 flex bison libtirpc-dev libcurl4-openssl-dev libxml2-dev \
    libjson-c-dev valgrind git wget curl nano pkg-config time libtool
```

### 2.4. Conda / Miniforge (Optional: For Python Post-Processing)

**OPTIONAL:** Conda will be used later after successfully running the WRF model when you want to analyze, visualize, or preprocess inputs/outputs in Python (`xarray`, `wrf-python`, `metpy`, `salem`, `pywinter`, `rioxarray`). If you only need to compile WRF right now, you can skip this step.

> **Tip (Anaconda vs. Miniforge):**  
> You can install [Anaconda](https://www.anaconda.com/products/individual), [Miniconda](https://docs.conda.io/projects/conda/en/stable/), or **[Miniforge](https://github.com/conda-forge/miniforge)** (recommended for research/institutional use because it defaults strictly to open-source `conda-forge` channels, includes the fast `mamba` solver, and avoids commercial Anaconda ToS restrictions).

#### Option A: Installing Miniforge (Recommended, Lightweight)

```bash
wget https://github.com/conda-forge/miniforge/releases/latest/download/Miniforge3-Linux-x86_64.sh
bash Miniforge3-Linux-x86_64.sh
```

#### Option B: Installing Anaconda (Original Walkthrough)

* Go to [https://repo.anaconda.com/archive/](https://repo.anaconda.com/archive/) to find the list of Anaconda releases.
* Select the release for your architecture (64-bit Linux uses `x86_64.sh`; e.g., `Anaconda3-2023.09-0-Linux-x86_64.sh`).
* Download and run the installer:

  ```bash
  wget https://repo.anaconda.com/archive/Anaconda3-2023.09-0-Linux-x86_64.sh
  bash Anaconda3-2023.09-0-Linux-x86_64.sh
  ```

* Follow the prompts to accept the license agreement and initialize Conda (`yes`).
* Close and reopen your terminal to reload your shell config, then disable automatic `base` activation so Conda's libraries **never accidentally interfere** with WRF's system compilers during `./configure` and `./compile`:

  ```bash
  conda deactivate && conda config --set auto_activate_base false
  ```

> **Crucial Warning:** Always make sure `(base)` or any other Conda environment is **deactivated** before compiling libraries, WRF, or WPS! Conda bundles its own `libnetcdf`, `libhdf5`, `zlib`, and sometimes `gcc` wrappers that can silently shadow your `Build_WRF/LIBRARIES` paths and cause cryptic linker errors.

* Verify the path when needed (`which conda`), or manually add it to `~/.bashrc` (or `~/.zshrc`):

  ```bash
  export PATH="$HOME/miniforge3/bin:$PATH"   # or $HOME/anaconda3/bin
  ```

---

## 3. Building Libraries

Before getting started, navigate to `Build_WRF` and create a directory called `LIBRARIES`:

```bash
cd ~/Build_WRF
mkdir -p LIBRARIES
cd LIBRARIES
```

The essential libraries required for WRF and WPS are:

1. **MPICH** ([mpich.org](https://www.mpich.org/)): Required to run WRF in distributed-memory parallel mode (`dmpar`) across multiple CPU cores. Although any MPI implementation (such as OpenMPI) can work, MPICH is the primary reference tested by NCAR.
2. **zlib** ([zlib.net](https://www.zlib.net/)): General-purpose lossless compression library used by `libpng`, `HDF5`, `NetCDF-4`, and WPS GRIB2 decoding.
3. **libpng** ([libpng.org](http://www.libpng.org/pub/png/libpng.html)): PNG compression library used by WPS `ungrib.exe` for GRIB2 files encoded with PNG packing.
4. **JasPer** ([jasper-software](https://github.com/jasper-software/jasper)): JPEG-2000 image coding library used by WPS `ungrib.exe` to decode modern GRIB2 meteorological files (such as GFS and ECMWF products).
5. **HDF5** ([hdfgroup.org](https://www.hdfgroup.org/solutions/hdf5/)): Hierarchical Data Format library required by NetCDF-4 for compressed, large-file scientific arrays.
6. **NetCDF (`netcdf-c` and `netcdf-fortran`)**: Central array-oriented scientific I/O format used by WRF and WPS for all inputs (`geo_em`, `met_em`, `wrfinput`, `wrfbdy`) and outputs (`wrfout`). `netcdf-c` must always be installed before `netcdf-fortran`.

### 3.1. Understanding Serial vs. Parallel HDF5/NetCDF (Read Before Compiling!)

This is the **#1 source of confusion** when building WRF + WPS from source:

* **Option 1, Standard Serial HDF5 + NetCDF (Recommended for 95% of users):**
  * You still compile **WRF with `dmpar` (MPI parallel)** so `wrf.exe` runs across all your CPU cores!
  * WRF's default I/O (`io_form = 2`, standard NetCDF-4) gathers output through Rank 0, or writes per-rank split files (`io_form = 102`), and **does not require** parallel HDF5 (`--enable-parallel`).
  * **Big benefit:** Building HDF5, `netcdf-c`, and `netcdf-fortran` with standard `gcc`/`gfortran` makes compiling **WPS in serial mode (`Option 1`)** completely clean and avoids MPI linker conflicts.
* **Option 2, Parallel HDF5 + NetCDF (`CC=mpicc --enable-parallel`):**
  * Only needed if you plan to run massive multi-node domains using parallel NetCDF-4 I/O (`io_form = 11` / parallel HDF5).
  * **Mandatory rule:** If you compile HDF5 and NetCDF with `CC=mpicc`, you **must** also compile **WPS with `dmpar` (`Option 3`)** so WPS links against the MPI libraries cleanly.

Both command variants are provided clearly below so you can choose deliberately.

### 3.2. Download the Library Source Tarballs

* Download file [`library-download.sh`](https://gist.github.com/bennyistanto/fb5dcfb1f9d9b3b8745e199523368a62#file-library-download-sh) and execute it, **or** download each tarball directly:

  ```bash
  cd ~/Build_WRF/LIBRARIES
  wget https://github.com/pmodels/mpich/releases/download/v3.4.3/mpich-3.4.3.tar.gz
  wget https://www2.mmm.ucar.edu/wrf/OnLineTutorial/compile_tutorial/tar_files/zlib-1.2.11.tar.gz
  wget https://www2.mmm.ucar.edu/wrf/OnLineTutorial/compile_tutorial/tar_files/libpng-1.2.50.tar.gz
  wget https://www2.mmm.ucar.edu/wrf/OnLineTutorial/compile_tutorial/tar_files/jasper-1.900.1.tar.gz
  wget https://docs.hdfgroup.org/archive/support/ftp/HDF5/releases/hdf5-1.12/hdf5-1.12.0/src/hdf5-1.12.0.tar.gz
  wget https://github.com/Unidata/netcdf-c/archive/refs/tags/v4.8.1.tar.gz -O netcdf-c-4.8.1.tar.gz
  wget https://github.com/Unidata/netcdf-fortran/archive/refs/tags/v4.5.4.tar.gz -O netcdf-fortran-4.5.4.tar.gz
  ```

  Inside `~/Build_WRF/LIBRARIES`, you will now have seven archives: `mpich`, `zlib`, `libpng`, `jasper`, `hdf5`, `netcdf-c`, and `netcdf-fortran`.

### 3.3. Configure Environment Variables

Before compiling, add the WRF build environment variables to your shell startup file (`~/.bashrc` on default Debian WSL2, or `~/.zshrc` if using Zsh).

Open your shell config file:

```bash
nano ~/.bashrc    # use ~/.zshrc if you run Zsh
```

Append the following block at the bottom (adjust `/home/bennyistanto` to `$HOME` or your own username):

```bash
# ==========================================
# WRF & WPS Build Environment Configuration
# ==========================================
# Compilers
export CC=/usr/bin/gcc
export CXX=/usr/bin/g++
export FC=/usr/bin/gfortran
export F77=/usr/bin/gfortran
export FCFLAGS="-m64"
export FFLAGS="-m64"

# Directories
export DIR="$HOME/Build_WRF/LIBRARIES"
export WRF_DIR="$HOME/Build_WRF/WRF"
export MPICH="$DIR/mpich"
export NETCDF="$DIR/netcdf"
export HDF5="$DIR/grib2"
export JASPERLIB="$DIR/grib2/lib"
export JASPERINC="$DIR/grib2/include"

# NetCDF-4 & Large-File Support (>2 GB wrfout files)
export WRFIO_NCD_LARGE_FILE_SUPPORT=1
export NETCDF_classic=0

# Paths & Dynamic Linker
export PATH="$DIR/grib2/bin:$MPICH/bin:$NETCDF/bin:$PATH"
export LD_LIBRARY_PATH="$NETCDF/lib:$DIR/grib2/lib:$MPICH/lib:$LD_LIBRARY_PATH"
export LDFLAGS="-L$DIR/grib2/lib"
export CPPFLAGS="-I$DIR/grib2/include"
```

Save and exit (`Ctrl+O`, `Enter`, `Ctrl+X`), then **immediately reload** your environment in the active terminal:

```bash
source ~/.bashrc    # or: source ~/.zshrc
```

Verify that the paths loaded properly:

```bash
echo "$DIR" && echo "$NETCDF"
```

> **Why this guide does NOT export `LIBS="..."` globally here:**  
> Earlier versions of this guide permanently added `export LIBS="-lnetcdf -lz -lhdf5_hl -lhdf5 -lm"` to `~/.zshrc` before compiling `netcdf-fortran`. Leaving `LIBS` set permanently in your shell forces *every* future `./configure` script (including unrelated tools, CM1, or Python C-extensions) to link against NetCDF/HDF5, which can cause unexpected build failures. Instead, I pass `LIBS` **inline** only on the `netcdf-fortran` configure line below!

### 3.4. Build Each Library Step-by-Step

It is important to build these libraries in the exact order below using the same compilers that will build WRF and WPS.

> **Speed Tip (`make -j$(nproc)` vs. `make check`):**  
> Running `make -j$(nproc)` compiles in parallel across all your WSL2 CPU cores (reducing total library build time from ~45 minutes to ~5–10 minutes!). Running `make check` on `mpich`, `hdf5`, and `netcdf-c` (especially with `--enable-large-file-tests` and `--enable-parallel-tests`) can take 30–60+ minutes or hang inside WSL2. You can safely run `make -j$(nproc)` followed by `make install`, and rely on NCAR's official Section 4 compatibility suite (`Fortran_C_NETCDF_MPI_tests.tar`) to verify that Fortran, C, NetCDF, and MPI work together cleanly.

> **Debian 13 / GCC 14+ Note:**  
> If you are on Debian 13 (GCC 14+), prepend `CFLAGS="-Wno-implicit-function-declaration"` to the `./configure` lines for `libpng-1.2.50` and `jasper-1.900.1`. On Debian 12 (GCC 12), this flag is harmless or unnecessary.

#### 1. MPICH

Details on configuration: [https://github.com/pmodels/mpich](https://github.com/pmodels/mpich)

```bash
cd ~/Build_WRF/LIBRARIES
tar -xzf mpich-3.4.3.tar.gz
cd mpich-3.4.3

# GCC 10+ requires -fallow-argument-mismatch for MPICH 3.x Fortran bindings
FFLAGS="-m64 -fallow-argument-mismatch" FCFLAGS="-m64 -fallow-argument-mismatch" \
  ./configure --prefix="$DIR/mpich" \
              --with-device=ch3:nemesis \
              --enable-fast=all,O3 \
              --disable-float \
              --enable-threads=multiple

make -j$(nproc)
make install
cd ..
```

Verify MPICH installed cleanly and is first on your `PATH`:

```bash
which mpicc mpif90 mpirun
mpirun --version
```

#### 2. zlib

Details on configuration: [https://www.zlib.net/zlib_faq.html#faq14](https://www.zlib.net/zlib_faq.html#faq14)

```bash
cd ~/Build_WRF/LIBRARIES
tar -xzf zlib-1.2.11.tar.gz
cd zlib-1.2.11

./configure --prefix="$DIR/grib2"
make -j$(nproc)
make install
cd ..
```

#### 3. libpng

Details on configuration: [https://github.com/pnggroup/libpng/blob/libpng16/INSTALL](https://github.com/pnggroup/libpng/blob/libpng16/INSTALL)

```bash
cd ~/Build_WRF/LIBRARIES
tar -xzf libpng-1.2.50.tar.gz
cd libpng-1.2.50

CFLAGS="-Wno-implicit-function-declaration" \
  ./configure --prefix="$DIR/grib2"
make -j$(nproc)
make install
cd ..
```

#### 4. JasPer

Details on configuration: [https://github.com/jasper-software/jasper/blob/master/INSTALL.txt](https://github.com/jasper-software/jasper/blob/master/INSTALL.txt)

```bash
cd ~/Build_WRF/LIBRARIES
tar -xzf jasper-1.900.1.tar.gz
cd jasper-1.900.1

CFLAGS="-Wno-implicit-function-declaration" \
  ./configure --prefix="$DIR/grib2"
make -j$(nproc)
make install
cd ..
```

#### 5. HDF5

Details on configuration: [https://docs.hdfgroup.org/hdf5/develop/_l_b_compiling.html](https://docs.hdfgroup.org/hdf5/develop/_l_b_compiling.html)

* **Option 1, Serial HDF5 (Recommended for clean WRF `dmpar` + WPS `serial`):**

  ```bash
  cd ~/Build_WRF/LIBRARIES
  tar -xzf hdf5-1.12.0.tar.gz
  cd hdf5-1.12.0

  ./configure --prefix="$DIR/grib2" \
              --with-zlib="$DIR/grib2" \
              --enable-hl \
              --enable-fortran
  make -j$(nproc)
  make install
  cd ..
  ```

* **Option 2, Parallel HDF5 (Only if you specifically want Parallel NetCDF-4 I/O; requires WPS `dmpar`):**

  ```bash
  CC=mpicc FC=mpif90 F77=mpif77 CXX=mpicxx \
    ./configure --prefix="$DIR/grib2" \
                --with-zlib="$DIR/grib2" \
                --enable-hl \
                --enable-fortran \
                --enable-parallel
  make -j$(nproc)
  make install
  cd ..
  ```

**Notes on HDF5 flags:**
* `--prefix="$DIR/grib2"`: Keeps `zlib`, `libpng`, `jasper`, and `hdf5` under one library prefix so `CPPFLAGS` and `LDFLAGS` stay concise (alternatively, you may use `--prefix="$DIR/hdf5"` and add `-I$DIR/hdf5/include` / `-L$DIR/hdf5/lib` to your paths).
* `--with-zlib="$DIR/grib2"`: Points HDF5 to the `zlib` compiled in Step 2 for NetCDF-4 compression.
* `--enable-hl`: Enables the High-Level API (required by `netcdf-c`).
* `--enable-fortran`: Enables Fortran bindings.
* `--enable-parallel`: *(Option 2 only)* Enables MPI-IO parallel HDF5.

#### 6. NetCDF-C

Details on configuration: [https://github.com/Unidata/netcdf-c/blob/main/INSTALL.md](https://github.com/Unidata/netcdf-c/blob/main/INSTALL.md)

* **Option 1, Serial NetCDF-C (Matches Serial HDF5 above, Recommended):**

  ```bash
  cd ~/Build_WRF/LIBRARIES
  tar -xzf netcdf-c-4.8.1.tar.gz
  cd netcdf-c-4.8.1

  CPPFLAGS="-I$DIR/grib2/include" LDFLAGS="-L$DIR/grib2/lib" \
    ./configure --prefix="$DIR/netcdf" \
                --disable-dap \
                --enable-netcdf-4 \
                --enable-shared \
                --enable-static \
                --enable-nczarr
  make -j$(nproc)
  make install
  cd ..
  ```

* **Option 2, Parallel NetCDF-C (Matches Parallel HDF5 above):**

  ```bash
  CC=mpicc FC=mpif90 F77=mpif77 CXX=mpicxx \
    CPPFLAGS="-I$DIR/grib2/include" LDFLAGS="-L$DIR/grib2/lib" \
    ./configure --prefix="$DIR/netcdf" \
                --disable-dap \
                --enable-netcdf-4 \
                --enable-shared \
                --enable-static \
                --enable-parallel-tests \
                --enable-nczarr
  make -j$(nproc)
  make install
  cd ..
  ```

Verify `nc-config` reports NetCDF-4 / HDF5 support:

```bash
nc-config --all
```

#### 7. NetCDF-Fortran

Notice how this command passes `CPPFLAGS`, `LDFLAGS`, and `LIBS` **inline** so `LIBS` does not pollute your global shell environment afterward!

* **Option 1, Serial NetCDF-Fortran (Matches Serial NetCDF-C, Recommended):**

  ```bash
  cd ~/Build_WRF/LIBRARIES
  tar -xzf netcdf-fortran-4.5.4.tar.gz
  cd netcdf-fortran-4.5.4

  CPPFLAGS="-I$DIR/netcdf/include -I$DIR/grib2/include" \
  LDFLAGS="-L$DIR/netcdf/lib -L$DIR/grib2/lib" \
  LIBS="-lnetcdf -lhdf5_hl -lhdf5 -lz -lm" \
    ./configure --prefix="$DIR/netcdf" \
                --enable-shared \
                --enable-static \
                --disable-fortran-type-check
  make -j$(nproc)
  make install
  cd ..
  ```

* **Option 2, Parallel NetCDF-Fortran (Matches Parallel NetCDF-C):**

  ```bash
  CC=mpicc FC=mpif90 F77=mpif77 CXX=mpicxx \
  CPPFLAGS="-I$DIR/netcdf/include -I$DIR/grib2/include" \
  LDFLAGS="-L$DIR/netcdf/lib -L$DIR/grib2/lib" \
  LIBS="-lnetcdf -lhdf5_hl -lhdf5 -lz -lm" \
    ./configure --prefix="$DIR/netcdf" \
                --enable-shared \
                --enable-static \
                --disable-fortran-type-check
  make -j$(nproc)
  make install
  cd ..
  ```

Verify `nf-config`:

```bash
nf-config --all
```

> **Important Reminders:**  
> * The `--prefix` installation directory must always be different from the unpacked source directory.  
> * Because this build uses shared libraries (`.so`), `$NETCDF/lib` and `$DIR/grib2/lib` must remain in `LD_LIBRARY_PATH` (already configured in Section 3.3).

---

## 4. Library Compatibility Test

After confirming the compilers and constructing MPICH, HDF5, and NetCDF, run NCAR's two integration tests to verify that Fortran, C, NetCDF, and MPI link cleanly together before compiling WRF.

* Navigate to the `TESTS` directory:

  ```bash
  cd ~/TESTS
  ```

* Download and extract the test archive:

  ```bash
  wget https://www2.mmm.ucar.edu/wrf/OnLineTutorial/compile_tutorial/tar_files/Fortran_C_NETCDF_MPI_tests.tar
  tar -xf Fortran_C_NETCDF_MPI_tests.tar
  ```

* Either download and run [`fortran-lib-test.sh`](https://gist.github.com/bennyistanto/fb5dcfb1f9d9b3b8745e199523368a62#file-fortran-lib-test-sh):

  ```bash
  bash fortran-lib-test.sh
  ```

* **Or run the two tests manually** (great for diagnosing any library path issues):

  **Test #1: Fortran + C + NetCDF**
  ```bash
  cp "$NETCDF/include/netcdf.inc" .
  gfortran -c 01_fortran+c+netcdf_f.f
  gcc -c 01_fortran+c+netcdf_c.c
  gfortran 01_fortran+c+netcdf_f.o 01_fortran+c+netcdf_c.o \
           -L"$NETCDF/lib" -lnetcdff -lnetcdf
  ./a.out
  ```

  **Test #2: Fortran + C + NetCDF + MPI**
  ```bash
  cp "$NETCDF/include/netcdf.inc" .
  mpif90 -c 02_fortran+c+netcdf+mpi_f.f
  mpicc -c 02_fortran+c+netcdf+mpi_c.c
  mpif90 02_fortran+c+netcdf+mpi_f.o 02_fortran+c+netcdf+mpi_c.o \
         -L"$NETCDF/lib" -lnetcdff -lnetcdf
  mpirun ./a.out
  ```

  Expected output:

  Test 1:
  ```text
  C function called by Fortran
  Values are xx = 2.00 and ii = 1
  SUCCESS test 1 fortran + c + netcdf
  ```

  Test 2:
  ```text
  C function called by Fortran
  Values are xx = 2.00 and ii = 1
  status = 2
  SUCCESS test 2 fortran + c + netcdf + mpi
  ```

  > **Troubleshooting:** If `./a.out` prints `error while loading shared libraries: libnetcdff.so`, run `source ~/.bashrc` (or `source ~/.zshrc`) and check `echo $LD_LIBRARY_PATH` to ensure `$NETCDF/lib` and `$DIR/grib2/lib` are present.

* After passing both tests, return to `Build_WRF`:

  ```bash
  cd ~/Build_WRF
  ```

---

## 5. Building WRF

Once all library compatibility tests pass, you can clone and build WRF from the official [wrf-model/WRF](https://github.com/wrf-model/WRF) GitHub repository.

* **Clone WRF WITH submodules (Critical for WRF v4.4+!):**

  ```bash
  cd ~/Build_WRF
  git clone --recurse-submodules https://github.com/wrf-model/WRF
  ```

  *(Recommended for reproducible research: pin an official release tag such as `--branch v4.6.1`, e.g., `git clone --recurse-submodules --branch v4.6.1 https://github.com/wrf-model/WRF`.)*

  > **Why `--recurse-submodules` is mandatory:**  
  > Starting with WRF v4.4+, key physics schemes such as the **Noah-MP** land-surface model live in external Git submodules (`phys/noahmp`). Cloning without `--recurse-submodules` leaves `phys/noahmp` empty and causes compilation or runtime failures. If you already cloned without it, run `git submodule update --init --recursive` inside `~/Build_WRF/WRF`.

* Enter the WRF directory:

  ```bash
  cd ~/Build_WRF/WRF
  ```

* *(Optional, only if you plan to use moving / vortex-following nests on Debian 12/13):* Since `libtirpc-dev` places `rpc/types.h` under `/usr/include/tirpc`, include it in `CPPFLAGS` before configuring:

  ```bash
  export CPPFLAGS="-I/usr/include/tirpc -I$DIR/grib2/include"
  export LDFLAGS="-L$DIR/grib2/lib -ltirpc"
  ```

* Run the configuration script:

  ```bash
  ./configure
  ```

  You will be asked to choose a compiler and parallelization mode (`serial`, `smpar`, `dmpar`, or `dm+sm`). **`dmpar` is strongly recommended.**

  > **What are the differences between Serial, SMPar, and DMPar compiles of WRF?**  
  > * **Serial:** Runs on a single CPU core (slow; only for tiny tests).  
  > * **SMPar (Shared-Memory Parallelism / OpenMP):** Uses threads within one machine, but is less thoroughly tested across all WRF physics options.  
  > * **DMPar (Distributed-Memory Parallelism / MPI):** Uses MPICH across multiple CPU cores on a workstation *or* across cluster nodes. This is the most robust and widely tested choice for WRF.  
  > Ref: [NCAR WRF Forum](https://forum.mmm.ucar.edu/threads/what-are-the-differences-between-serial-smpar-and-dmpar-compiles-of-wrf.65/)

  ```text
  ------------------------------------------------------------------------
  Please select from among the following Linux x86_64 options:
  ...
   32. (serial)  33. (smpar)  34. (dmpar)  35. (dm+sm)   GNU (gfortran/gcc)
  ...
  Enter selection [1-83] :
  ```

  * Type **`34`** (`GNU gfortran/gcc dmpar`) and press `ENTER`. *(Verify the option number on your screen in case a newer WRF version shifted the numbering!)*
  * Then choose the nesting option `(0=no nesting, 1=basic, 2=preset moves, 3=vortex following) [default 0]`: type **`1`** (`basic`, which supports static nested domains including multi-nest WRF-LES) and press `ENTER`.

  If everything goes well, you will see:

  ```text
  Configuration successful!
  ...
  NetCDF version: 4.8.1
  Enabled NetCDF-4/HDF-5: yes
  ...
  This build of WRF will use NETCDF4 with HDF5 compression
  ```

* Next, compile WRF for your target case. Available case names include:

  ```text
  em_real             (3D real-data case, most common!)
  em_quarter_ss       (3D idealized supercell)
  em_b_wave           (3D idealized baroclinic wave)
  em_les              (3D idealized Large-Eddy Simulation)
  em_heldsuarez       (3D idealized global)
  em_tropical_cyclone (3D idealized tropical cyclone)
  em_hill2d_x         (2D idealized flow over hill)
  em_squall2d_x / _y  (2D idealized squall line)
  em_seabreeze2d_x    (2D idealized sea breeze)
  em_scm_xy           (1D single-column model)
  ```

  Compile `em_real` in parallel by exporting `J` (WRF's `./compile` script reads the `J` environment variable, defaulting to `-j 2` otherwise), logging both stdout and stderr to `log.compile`:

  ```bash
  export J="-j 16"   # or "-j $(nproc)" on high-core workstations
  ./compile em_real > log.compile 2>&1
  ```

  *(Debian 13 / GCC 14+ note: before compiling, add `-Wno-implicit-function-declaration -Wno-incompatible-pointer-types -Wno-int-conversion` to `CFLAGS_LOCAL` and `CC_TOOLS` in `configure.wrf` so legacy C utilities compile cleanly under GCC 14.)*

  *(Tip: In a second WSL2 terminal, you can watch the build live with `tail -f ~/Build_WRF/WRF/log.compile`.)*

  Compilation typically takes **10–30 minutes** depending on CPU cores. At the end of `log.compile`, you should see:

  ```text
  ==========================================================================
  --->                  Executables successfully built                  <---

  -rwxr-xr-x 1 bennyistanto bennyistanto ... main/ndown.exe
  -rwxr-xr-x 1 bennyistanto bennyistanto ... main/real.exe
  -rwxr-xr-x 1 bennyistanto bennyistanto ... main/tc.exe
  -rwxr-xr-x 1 bennyistanto bennyistanto ... main/wrf.exe
  ==========================================================================
  ```

* Verify that all four executables exist and are non-zero in size:

  ```bash
  ls -lh main/*.exe
  ```

  * `wrf.exe`: Main atmospheric model executable
  * `real.exe`: Real-data initial & lateral boundary condition generator (`wrfinput`, `wrfbdy`)
  * `ndown.exe`: One-way offline nesting utility (very useful for running a separate high-res LES inner nest!)
  * `tc.exe`: Tropical cyclone bogusing utility (serial only)

  These executables are automatically symlinked into both `WRF/run/` and `WRF/test/em_real/`. If any executable is missing, inspect errors with:

  ```bash
  grep -i "error" log.compile | head -n 40
  ```

---

## 6. Building WPS

After WRF compiles cleanly, build **WPS** (WRF Pre-Processing System) for real-data cases. WPS requires the compiled WRF I/O libraries (`WRF_DIR`).

* Navigate to `Build_WRF` and clone WPS:

  ```bash
  cd ~/Build_WRF
  git clone https://github.com/wrf-model/WPS
  cd WPS
  ./clean
  ```

  *(Optional: match your WRF release tag, e.g., `git clone --branch v4.6.0 https://github.com/wrf-model/WPS`.)*

* Verify that `JASPERLIB`, `JASPERINC`, and `WRF_DIR` are set correctly:

  ```bash
  export JASPERLIB="$DIR/grib2/lib"
  export JASPERINC="$DIR/grib2/include"
  export WRF_DIR="$HOME/Build_WRF/WRF"
  echo "WRF_DIR=$WRF_DIR | JASPERLIB=$JASPERLIB"
  ```

* Run `./configure`:

  ```bash
  ./configure
  ```

  ```text
  Please select from among the following supported platforms.

     1.  Linux x86_64, gfortran    (serial)
     2.  Linux x86_64, gfortran    (serial_NO_GRIB2)
     3.  Linux x86_64, gfortran    (dmpar)
     4.  Linux x86_64, gfortran    (dmpar_NO_GRIB2)
  ```

  **Which option should you pick, `1` (`serial`) or `3` (`dmpar`)?**
  * **Choose `1` (`serial` with GRIB2)** if you compiled HDF5/NetCDF **serially (Option 1 in Section 3.4)**. This is NCAR's standard recommendation, even when WRF itself is compiled with `dmpar`! Serial `geogrid.exe`, `ungrib.exe`, and `metgrid.exe` run in seconds to a few minutes for regional domains and avoid MPI linker issues.
  * **Choose `3` (`dmpar` with GRIB2)** if you compiled HDF5/NetCDF with **parallel MPI (`CC=mpicc`, Option 2 in Section 3.4)**, OR if you are generating very large sub-kilometer domains and want to parallelize `geogrid.exe` / `metgrid.exe` with `mpirun -np 8 ./geogrid.exe`. *(Note: `ungrib.exe` always runs serially regardless of whether you choose `1` or `3`.)*

* **Quick `configure.wps` sanity check (important when NetCDF-4 / HDF5 is enabled):**  
  Open `configure.wps` (`nano configure.wps`) and confirm:
  1. `WRF_DIR = /home/<username>/Build_WRF/WRF` points to your compiled WRF directory.
  2. If `./compile` later complains about undefined `H5...` symbols during linking, ensure the `WRF_LIB` line in `configure.wps` ends with `-lnetcdff -lnetcdf -lhdf5_hl -lhdf5 -lz` (and `-L$(DIR)/grib2/lib`).

* Compile WPS:

  ```bash
  ./compile > log.compile 2>&1
  ```

  Compilation takes only 1–3 minutes.

* Verify all **three** executables exist and are non-zero in size:

  ```bash
  ls -lh geogrid/src/geogrid.exe ungrib/src/ungrib.exe metgrid/src/metgrid.exe
  ```

  You should see symlinks in the top-level `WPS/` directory:
  * `geogrid.exe` -> `geogrid/src/geogrid.exe`
  * `ungrib.exe` -> `ungrib/src/ungrib.exe`
  * `metgrid.exe` -> `metgrid/src/metgrid.exe`

---

## 7. Static Geography Data

To run real-data simulations, `geogrid.exe` requires terrestrial static fields (topography, land use, soil type, albedo, greenness fraction). Official datasets are hosted at [NCAR WPS Geographical Static Data Downloads](https://www2.mmm.ucar.edu/wrf/users/download/get_sources_wps_geog.html).

* Navigate to `~/Build_WRF` and download the mandatory high-resolution package (~2.6 GB compressed, expands to ~29 GB uncompressed; ensure you have enough disk space):

  ```bash
  cd ~/Build_WRF
  wget https://www2.mmm.ucar.edu/wrf/src/wps_files/geog_high_res_mandatory.tar.gz
  ```

  *(For a smaller download during quick testing, NCAR also offers `geog_low_res_mandatory.tar.gz`, ~200 MB compressed / ~2.5 GB uncompressed.)*

* Extract the archive directly (it unpacks into a folder already named `WPS_GEOG/`):

  ```bash
  tar -xzf geog_high_res_mandatory.tar.gz
  ls -lh WPS_GEOG
  ```

  *(If you extracted an older archive that unpacked into a folder named `geog`, rename it with `mv geog WPS_GEOG`.)*

* Point `WPS/namelist.wps` to your `WPS_GEOG` folder in the `&geogrid` section:

  ```bash
  cd ~/Build_WRF/WPS
  nano namelist.wps
  ```

  Set `geog_data_path`, **note that Fortran namelists require single quotes around string paths**:

  ```fortran
  geog_data_path = '/home/bennyistanto/Build_WRF/WPS_GEOG/',
  ```

  Save and close (`Ctrl+O`, `Enter`, `Ctrl+X`).

> **Note for Sub-Kilometer / Urban / Complex-Terrain Research (e.g., Bandung Basin LES):**  
> The default `WPS_GEOG` terrain (`GMTED2010` ~30 arc-sec / ~900 m) and `MODIS` land-use (~500 m–1 km) are sufficient to verify your WRF installation, but for sub-kilometer convective modeling you can later inject higher-resolution **30 m Copernicus DEM / 8 m BIG DEMNAS** terrain and **10–30 m Sentinel/Prithvi-EO land-use & urban canopy** data directly into `geo_em.d0*.nc` using Python (`rioxarray` + `xarray`).

---

## 8. Real-time Data & Historical Inputs

To run real-data cases, WRF requires 3D meteorological fields for initial and lateral boundary conditions (traditionally GRIB2 files processed by `ungrib.exe`).

### 8.1. Real-Time NCEP GFS Data (Last 2–3 Days)

The National Centers for Environmental Prediction (NCEP) operates the Global Forecast System (GFS) four times per day (`00`, `06`, `12`, `18 UTC`) at `0.25°` (~25 km) and `0.50°` (~50 km) horizontal resolution, freely available roughly 4 hours after each cycle.

* For example, for 0 h, 3 h, and 6 h forecast times from the `00 UTC` cycle:

  ```text
  gfs.t00z.pgrb2.0p25.f000   (analysis / 0 h)
  gfs.t00z.pgrb2.0p25.f003   (+3 h)
  gfs.t00z.pgrb2.0p25.f006   (+6 h)
  ```

* Create a `DATA` directory inside `~/Build_WRF`:

  ```bash
  cd ~/Build_WRF
  mkdir -p DATA
  cd DATA
  ```

* Download the latest real-time GRIB2 files (replace `YYYYMMDD` with today's or yesterday's UTC date, as NCEP servers retain only the latest ~2–3 days):

  ```bash
  DATE=$(date -u +%Y%m%d)
  wget "https://ftp.ncep.noaa.gov/data/nccf/com/gfs/prod/gfs.${DATE}/00/atmos/gfs.t00z.pgrb2.0p25.f000"
  wget "https://ftp.ncep.noaa.gov/data/nccf/com/gfs/prod/gfs.${DATE}/00/atmos/gfs.t00z.pgrb2.0p25.f003"
  wget "https://ftp.ncep.noaa.gov/data/nccf/com/gfs/prod/gfs.${DATE}/00/atmos/gfs.t00z.pgrb2.0p25.f006"
  ```

  Link the appropriate Vtable (`ln -sf ungrib/Variable_Tables/Vtable.GFS Vtable`) and run `./link_grib.csh ~/Build_WRF/DATA/gfs.*` inside `~/Build_WRF/WPS` before running `./ungrib.exe`.

### 8.2. Historical Case Studies & Modern AI Weather Model Inputs

Because NCEP's real-time server only keeps 2–3 days online, for historical severe-weather reconstructions (such as the **21 February 2024 Rancaekek tornado**), use one of these archives instead:

1. **ERA5 Reanalysis (0.25°, hourly):** Download surface + pressure-level GRIB files via the [Copernicus Climate Data Store (CDS) API](https://cds.climate.copernicus.eu/) and use `Vtable.ECMWF` in WPS.
2. **Historical NCEP GFS 0.25° (2015–present):** Free archive on [NSF NCAR Research Data Archive (`d084001`)](https://rda.ucar.edu/datasets/d084001/) using `Vtable.GFS`.
3. **AI Weather Models (WeatherNext 3, ECMWF AIFS, Microsoft Aurora):** Since modern AI weather models distribute 3D pressure-level outputs in **Zarr / NetCDF** rather than GRIB2, you can bypass `ungrib.exe` completely by converting their fields directly into **WPS Intermediate Format (`FILE:YYYY-MM-DD_HH`)** in Python using `xarray` + `pywinter`, then running `metgrid.exe` and `real.exe` normally.

---

## 9. Companion Model: Building CM1 (Cloud Model 1)

George Bryan's **CM1** (`cm1r22.0`) compiles in under 2 minutes using the exact same MPICH + NetCDF-4 stack in `~/Build_WRF/LIBRARIES`:

```bash
source ~/Build_WRF/wrf_env.sh
mkdir -p ~/Build_WRF/CM1 && cd ~/Build_WRF/CM1
wget https://www2.mmm.ucar.edu/people/bryan/cm1/cm1r22.0.tar.gz
tar -xzf cm1r22.0.tar.gz
cd cm1r22.0/src
```

In `src/Makefile`, enable GNU MPI + NetCDF-4 (with `-fallow-argument-mismatch` for GFortran 10–14+):

```makefile
OUTPUTINC = -I$(NETCDF)/include
OUTPUTLIB = -L$(NETCDF)/lib -L$(DIR)/grib2/lib
OUTPUTOPT = -DNETCDF
LINKOPTS  = -lnetcdff -lnetcdf -lhdf5_hl -lhdf5 -lz
FC        = mpif90
OPTS      = -ffree-form -ffree-line-length-none -O2 -finline-functions -fallow-argument-mismatch
CPP       = cpp -C -P -traditional -Wno-invalid-pp-token -ffreestanding
DM        = -DMPI
```

Then compile and verify `../run/cm1.exe`:

```bash
make -j16
ls -lh ../run/cm1.exe
```

---

## References

* NCAR Official WRF Compilation Tutorial: [https://www2.mmm.ucar.edu/wrf/OnLineTutorial/compilation_tutorial.php](https://www2.mmm.ucar.edu/wrf/OnLineTutorial/compilation_tutorial.php)
* WRF Model GitHub Repository: [https://github.com/wrf-model/WRF](https://github.com/wrf-model/WRF)
* WPS GitHub Repository: [https://github.com/wrf-model/WPS](https://github.com/wrf-model/WPS)
* WRF & MPAS-A Users Support Forum: [https://forum.mmm.ucar.edu/](https://forum.mmm.ucar.edu/)
* Original Gist by Benny Istanto: [https://gist.github.com/bennyistanto/fb5dcfb1f9d9b3b8745e199523368a62](https://gist.github.com/bennyistanto/fb5dcfb1f9d9b3b8745e199523368a62)
