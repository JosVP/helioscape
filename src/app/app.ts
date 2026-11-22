import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { GameBrowserInputDirective } from './shared/directives/game-browser-input.directive';

@Component({
  selector: 'app-root',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet],
  hostDirectives: [GameBrowserInputDirective],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class AppComponent {}
