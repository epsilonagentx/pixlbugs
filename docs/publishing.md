# Publishing the Docker image

The image is published to the GitHub Container Registry, as
`ghcr.io/epsilonagentx/pixlbugs`, for both `amd64` (most PCs and servers) and
`arm64` (Apple Silicon Macs, Raspberry Pi, ARM servers). This page is about
making a release; to just run the game in Docker, see the
[README](../README.md#run-it-in-docker).

## On GitHub

Pushing a version tag such as `1.0.3` does it for you: the `Docker image`
workflow (`.github/workflows/docker-publish.yml`) builds both images, each on a
GitHub runner with that processor, so the ARM one isn't built under emulation,
and pushes them to `ghcr.io/epsilonagentx/pixlbugs` as one tag for the version
and one `latest` tag. It needs no secrets, since it logs in with the workflow's
own token, and it stops if the tag differs from the version in `package.json`.
A pull request that changes the image only builds it, as a check.

After the first push, check the package's visibility under its settings on
GitHub: a new package may start out private, and has to be public for anyone to
pull it without logging in.

## By hand

The steps below build, test and upload the same images from your own machine.
For a new version, also change the `image` line in `compose.yaml`.

Every command here uses two shell variables: the version, which is read from
`package.json`, and your GitHub username in lowercase. Set them in the shell
you use for all four steps:

```sh
version=$(node -p "require('./package.json').version")
user=your-github-username
```

**1. Build an image file for each processor** into `docker-build/` (ignored by
git and Docker):

```sh
for arch in amd64 arm64; do
  mkdir -p docker-build/$arch
  docker buildx build --platform linux/$arch \
    -t pixlbugs:$version-$arch \
    --output type=docker,dest=docker-build/$arch/pixlbugs-$version-$arch.tar .
done
```

This gives `docker-build/amd64/pixlbugs-$version-amd64.tar` and
`docker-build/arm64/pixlbugs-$version-arm64.tar`. Building the `arm64` image
on an `amd64` machine needs QEMU emulation: Docker Desktop includes it, and on
Linux `docker run --privileged --rm tonistiigi/binfmt --install arm64` adds it.

**2. Test both images with Compose before uploading.** `IMAGE` picks the image
to run, and `--pull never` makes Compose use the local image. Open
`http://localhost:8000` while each one runs:

```sh
IMAGE=pixlbugs:$version-amd64 docker compose up -d --pull never
docker compose exec pixlbugs node -p process.arch    # x64
docker compose down

# the ARM image, under emulation on an amd64 machine:
IMAGE=pixlbugs:$version-arm64 DOCKER_DEFAULT_PLATFORM=linux/arm64 docker compose up -d --pull never
docker compose exec pixlbugs node -p process.arch    # arm64
docker compose down
```

If the images aren't loaded on this machine yet, run
`docker load -i docker-build/<arch>/pixlbugs-$version-<arch>.tar` first.

**3. Upload them.** A registry doesn't take `.tar` files directly: load each
file into Docker, tag it with your username, and push it. Then join the two
into one tag for the version and one `latest` tag that cover both processors:

```sh
docker login ghcr.io -u $user
for arch in amd64 arm64; do
  docker load -i docker-build/$arch/pixlbugs-$version-$arch.tar
  docker tag pixlbugs:$version-$arch ghcr.io/$user/pixlbugs:$version-$arch
  docker push ghcr.io/$user/pixlbugs:$version-$arch
done
docker buildx imagetools create \
  -t ghcr.io/$user/pixlbugs:$version -t ghcr.io/$user/pixlbugs:latest \
  ghcr.io/$user/pixlbugs:$version-amd64 ghcr.io/$user/pixlbugs:$version-arm64
```

`docker buildx imagetools inspect ghcr.io/$user/pixlbugs:latest` should list
`linux/amd64` and `linux/arm64`. `docker login` asks for a password: give it a
GitHub personal access token (classic) with the `write:packages` scope.

**4. Test it from the registry.** Compose downloads the current image on every
`up`, from the `image` in `compose.yaml` (`ghcr.io/$user/pixlbugs:$version`):

```sh
docker compose up -d
docker compose exec pixlbugs node -p process.arch    # x64
docker compose down

# the ARM image, under emulation on an amd64 machine:
DOCKER_DEFAULT_PLATFORM=linux/arm64 docker compose up -d
docker compose exec pixlbugs node -p process.arch    # arm64
docker compose down
```

Or without Compose:

```sh
docker run --pull always --rm --init -p 127.0.0.1:8000:8000 ghcr.io/$user/pixlbugs
# the ARM image, under emulation on an amd64 machine:
docker run --pull always --rm --init --platform linux/arm64 -p 127.0.0.1:8000:8000 ghcr.io/$user/pixlbugs
```
