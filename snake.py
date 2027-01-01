import pygame
import sys
import random

pygame.init()

# ── Window ────────────────────────────────────────────────────────────────────
WIDTH, HEIGHT = 600, 400
screen = pygame.display.set_mode((WIDTH, HEIGHT))
pygame.display.set_caption("Snake Game")

# ── Colors ────────────────────────────────────────────────────────────────────
BLACK      = (0,   0,   0)
GREEN      = (0,   200, 80)
DARK_GREEN = (0,   150, 50)
RED        = (220, 50,  50)
WHITE      = (255, 255, 255)
GRAY       = (40,  40,  40)

# ── Constants ─────────────────────────────────────────────────────────────────
CELL_SIZE = 20
FPS       = 10

# ── Font ──────────────────────────────────────────────────────────────────────
font_small = pygame.font.SysFont("Arial", 20, bold=True)
font_large = pygame.font.SysFont("Arial", 36, bold=True)

# ── Helpers ───────────────────────────────────────────────────────────────────

def spawn_food(snake):
    """Return a random grid position not occupied by the snake."""
    while True:
        x = random.randrange(0, WIDTH,  CELL_SIZE)
        y = random.randrange(0, HEIGHT, CELL_SIZE)
        if (x, y) not in snake:
            return (x, y)


def draw_cell(surface, color, pos, shrink=2):
    """Draw a rounded rectangle for one grid cell."""
    x, y = pos
    rect = pygame.Rect(x + shrink, y + shrink,
                       CELL_SIZE - shrink * 2, CELL_SIZE - shrink * 2)
    pygame.draw.rect(surface, color, rect, border_radius=4)


def draw_grid(surface):
    """Draw a subtle background grid."""
    for gx in range(0, WIDTH, CELL_SIZE):
        pygame.draw.line(surface, GRAY, (gx, 0), (gx, HEIGHT))
    for gy in range(0, HEIGHT, CELL_SIZE):
        pygame.draw.line(surface, GRAY, (0, gy), (WIDTH, gy))


def show_game_over(surface, score):
    """Render a game-over overlay; return True to restart or exit."""
    overlay = pygame.Surface((WIDTH, HEIGHT), pygame.SRCALPHA)
    overlay.fill((0, 0, 0, 160))
    surface.blit(overlay, (0, 0))

    msg1 = font_large.render("GAME OVER", True, RED)
    msg2 = font_small.render(f"Score: {score}", True, WHITE)
    msg3 = font_small.render("Press R to Restart  |  Q to Quit", True, WHITE)

    surface.blit(msg1, msg1.get_rect(center=(WIDTH // 2, HEIGHT // 2 - 50)))
    surface.blit(msg2, msg2.get_rect(center=(WIDTH // 2, HEIGHT // 2)))
    surface.blit(msg3, msg3.get_rect(center=(WIDTH // 2, HEIGHT // 2 + 40)))
    pygame.display.update()

    while True:
        for event in pygame.event.get():
            if event.type == pygame.QUIT:
                pygame.quit()
                sys.exit()
            if event.type == pygame.KEYDOWN:
                if event.key == pygame.K_r:
                    return True   # restart
                if event.key == pygame.K_q:
                    pygame.quit()
                    sys.exit()


def reset_game():
    """Return a fresh game state."""
    snake     = [(100, 100), (80, 100), (60, 100)]
    direction = (CELL_SIZE, 0)
    food      = spawn_food(snake)
    score     = 0
    return snake, direction, food, score


# ── Main loop ─────────────────────────────────────────────────────────────────
clock = pygame.time.Clock()
snake, direction, food, score = reset_game()

running = True
while running:
    # ── Events ────────────────────────────────────────────────────────────────
    for event in pygame.event.get():
        if event.type == pygame.QUIT:
            running = False

        if event.type == pygame.KEYDOWN:
            # Prevent reversing direction (180-degree turn)
            if event.key == pygame.K_UP and direction != (0, CELL_SIZE):
                direction = (0, -CELL_SIZE)
            elif event.key == pygame.K_DOWN and direction != (0, -CELL_SIZE):
                direction = (0, CELL_SIZE)
            elif event.key == pygame.K_LEFT and direction != (CELL_SIZE, 0):
                direction = (-CELL_SIZE, 0)
            elif event.key == pygame.K_RIGHT and direction != (-CELL_SIZE, 0):
                direction = (CELL_SIZE, 0)

    # ── Move snake ────────────────────────────────────────────────────────────
    head_x, head_y = snake[0]
    new_head = (head_x + direction[0], head_y + direction[1])

    # Wall collision check
    if not (0 <= new_head[0] < WIDTH and 0 <= new_head[1] < HEIGHT):
        if show_game_over(screen, score):
            snake, direction, food, score = reset_game()
            continue

    # Self-collision check
    if new_head in snake:
        if show_game_over(screen, score):
            snake, direction, food, score = reset_game()
            continue

    snake.insert(0, new_head)

    # Food eaten?
    if new_head == food:
        score += 1
        food = spawn_food(snake)   # grow: don't pop tail
    else:
        snake.pop()                # normal move: remove tail

    # ── Draw ──────────────────────────────────────────────────────────────────
    screen.fill(BLACK)
    draw_grid(screen)

    # Draw food
    draw_cell(screen, RED, food, shrink=1)

    # Draw snake body (head is darker to distinguish it)
    for i, segment in enumerate(snake):
        color = GREEN if i > 0 else DARK_GREEN
        draw_cell(screen, color, segment)

    # Draw score
    score_surf = font_small.render(f"Score: {score}", True, WHITE)
    screen.blit(score_surf, (8, 6))

    pygame.display.update()
    clock.tick(FPS)

pygame.quit()
sys.exit()
